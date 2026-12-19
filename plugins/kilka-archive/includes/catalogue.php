<?php
namespace Kilka\Archive;
defined( 'ABSPATH' ) || exit;

function settings() {
	$defaults = array(
		'page' => 0, 'live' => 0, 'after' => 1, 'books_first' => 0, 'language' => '',
		'exhibitions' => __( 'Exhibitions', 'kilka-archive' ), 'issues' => __( 'New Year editions', 'kilka-archive' ),
		'after_label' => __( 'Past exhibitions', 'kilka-archive' ),
	);
	return array_intersect_key( (array) get_option( SETTINGS, array() ), $defaults ) + $defaults;
}

function reader( $id ) {
	return $id && 'page' === get_post_type( $id ) && defined( 'KILKA_READER_TEMPLATE' )
		&& KILKA_READER_TEMPLATE === get_page_template_slug( $id );
}

function visible( $id, $type = 'page' ) {
	$post = $id ? get_post( $id ) : null;
	return $post && $post->post_type === $type && ! $post->post_password && is_post_publicly_viewable( $post );
}

function archive_url( $section = '' ) {
	$id = settings()['page'];
	return visible( $id ) && ! reader( $id ) ? get_permalink( $id ) . ( $section ? '#' . $section : '' ) : '';
}

function data( $id, $key = RELEASE ) {
	$value = $id ? get_post_meta( $id, $key, true ) : array();
	return is_array( $value ) ? $value : array();
}

function date_ok( $day ) {
	$d = \DateTimeImmutable::createFromFormat( '!Y-m-d', $day );
	return $d && $d->format( 'Y-m-d' ) === $day;
}

function date_string( $day, $year = true ) {
	if ( ! date_ok( $day ) ) {
		return '';
	}
	$time = new \DateTimeImmutable( $day, wp_timezone() );
	if ( 'ru' === settings()['language'] || ( ! settings()['language'] && str_starts_with( get_locale(), 'ru' ) ) ) {
		$months = explode( ' ', 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря' );
		return $time->format( 'j' ) . "\u{00a0}" . $months[ (int) $time->format( 'n' ) - 1 ] . ( $year ? $time->format( ' Y' ) : '' );
	}
	return wp_date( $year ? get_option( 'date_format' ) : 'j F', $time->getTimestamp(), wp_timezone() );
}

function dates( $item ) {
	$end = $item['end'] ?? '';
	$start = $item['start'] ?? '';
	$range = $start && $end && $start !== $end;
	return ( $range ? date_string( $start, substr( $end, 0, 4 ) !== substr( $start, 0, 4 ) ) . ' — ' : '' ) . date_string( $end );
}

function title( $id, $item ) {
	return ! empty( $item['title'] ) ? $item['title'] : get_the_title( $id );
}

function image( $id, $size = 'full' ) {
	if ( ! $id || ! wp_attachment_is_image( $id ) || 'trash' === get_post_status( $id ) ) {
		return '';
	}
	return (string) wp_get_attachment_image_url( $id, $size );
}

function download( $id ) {
	if ( $id && 'attachment' === get_post_type( $id ) && 'trash' !== get_post_status( $id )
		&& in_array( get_post_mime_type( $id ), array( 'application/pdf', 'application/epub+zip' ), true ) ) {
		return (string) wp_get_attachment_url( $id );
	}
	return '';
}

function contents( $item ) {
	return array_values( array_filter( $item['stories'] ?? array(), static function ( $id ) {
		return reader( $id ) && visible( $id );
	} ) );
}

function scheduled( $item ) {
	return ! empty( $item['scheduled'] ) && current_time( 'Y-m-d' ) <= $item['end'];
}

function fingerprint( $id ) {
	return hash( 'sha256', (string) get_post_field( 'post_content', $id, 'raw' ) );
}

function ready_to_close( $id, $item ) {
	return image( $item['cover'] ) && image( $item['scroll'] )
		&& ( empty( $item['mobile'] ) || image( $item['mobile'] ) )
		&& $item['revision'] === fingerprint( $id );
}

// A pending closure must never replace the exhibition with a broken or outdated capture.
function published( $id ) {
	$item = data( $id );
	if ( ! $item || scheduled( $item ) || ! visible( $id, 'show' === $item['kind'] ? SHOW : 'page' ) ) {
		return array();
	}
	if ( 'show' === $item['kind'] && ! empty( $item['scheduled'] ) && ! get_post_meta( $id, '_kilka_archive_closed', true ) ) {
		if ( ! ready_to_close( $id, $item ) ) {
			return array();
		}
		update_post_meta( $id, '_kilka_archive_closed', 1 );
	}
	return $item;
}

function catalogue( $preview_id = 0 ) {
	$sets = array( 'exhibitions' => array(), 'issues' => array() );
	$records = get_posts( array(
		'post_type' => array( SHOW, 'page' ), 'post_status' => 'publish', 'has_password' => false,
		'posts_per_page' => -1, 'meta_key' => RELEASE, 'orderby' => 'title', 'order' => 'ASC',
	) );
	foreach ( $records as $post ) {
		$item = published( $post->ID );
		if ( ! $item || ( 'story' === $item['kind'] && ! reader( $post->ID ) ) ) {
			continue;
		}
		$section = 'show' === $item['kind'] ? 'exhibitions' : 'issues';
		$sets[ $section ][ $post->ID ] = $item;
	}
	if ( $preview_id ) {
		$draft = data( $preview_id, WORKING );
		if ( $draft ) {
			$section = 'show' === $draft['kind'] ? 'exhibitions' : 'issues';
			$sets[ $section ][ $preview_id ] = $draft;
		}
	}
	foreach ( $sets as &$rows ) {
		uasort( $rows, static fn( $a, $b ) => ( $b['end'] ?? '' ) <=> ( $a['end'] ?? '' ) );
	}
	return settings()['books_first'] ? array_reverse( $sets, true ) : $sets;
}

function editor_url( $tab = 'shows', $id = 0 ) {
	return add_query_arg( array( 'page' => INDEX, 'tab' => $tab, 'item' => $id ), admin_url( 'admin.php' ) );
}

function preview_link( $id, $mode = 'preview' ) {
	$url = add_query_arg( 'ka_' . $mode, wp_create_nonce( 'ka_' . $mode . '_' . $id ), get_permalink( $id ) );
	return 'draft' === get_post_status( $id ) ? add_query_arg( 'preview', 'true', $url ) : $url;
}

function authorized( $id, $mode ) {
	$token = $_GET[ 'ka_' . $mode ] ?? '';
	return is_string( $token ) && $token && current_user_can( 'manage_options' ) && current_user_can( 'edit_post', $id )
		&& wp_verify_nonce( $token, 'ka_' . $mode . '_' . $id );
}
