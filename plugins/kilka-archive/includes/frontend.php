<?php
namespace Kilka\Archive;
defined( 'ABSPATH' ) || exit;

function live_url() {
	$id = settings()['live'];
	return visible( $id, SHOW ) && ! published( $id ) ? get_permalink( $id ) : '';
}

function arrow( $back = false ) {
	if ( function_exists( 'kilka_get_button_arrow' ) ) {
		$icon = kilka_get_button_arrow();
	} else {
		$icon = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="M5 12h14M12 5l7 7-7 7"/></svg>';
	}
	return '<span class="ka-arrow' . ( $back ? ' is-back' : '' ) . '" aria-hidden="true">' . $icon . '</span>';
}

function route_reader( $id ) {
	$target = '';
	$via = $_GET['via'] ?? '';
	if ( 'archive' === $via && 'story' === ( published( $id )['kind'] ?? '' ) ) {
		$target = archive_url( 'new-year' );
		$label = settings()['issues'];
	} else {
		$parent = isset( $_GET['ka_issue'] ) ? absint( $_GET['ka_issue'] ) : wp_get_post_parent_id( $id );
		$issue = $parent ? published( $parent ) : array();
		if ( 'book' === ( $issue['kind'] ?? '' ) && in_array( $id, contents( $issue ), true ) ) {
			$target = get_permalink( $parent ) . '#contents';
			$label = __( 'Back to contents', 'kilka-archive' );
		}
	}
	if ( ! $target ) {
		return;
	}
	add_filter( 'the_content', static function ( $html ) use ( $id, $target, $label ) {
		if ( ! in_the_loop() || ! is_main_query() || get_the_ID() !== $id ) {
			return $html;
		}
		$tags = new \WP_HTML_Tag_Processor( $html );
		if ( $tags->next_tag( array( 'tag_name' => 'a', 'class_name' => 'kilka-reader-return' ) ) ) {
			$tags->set_attribute( 'href', $target );
			$tags->set_attribute( 'aria-label', $label );
		}
		return $tags->get_updated_html();
	}, 50 );
}

function style() {
	wp_enqueue_style( INDEX, asset( 'archive.css' ), array(), version( 'archive.css' ) );
}

function route() {
	if ( is_admin() || is_feed() || is_embed() ) {
		return;
	}
	$s = settings();
	$id = get_queried_object_id();
	if ( ! is_singular() || ! $id || post_password_required( $id ) ) {
		return;
	}
	if ( reader( $id ) ) {
		route_reader( $id );
		return;
	}
	$index = is_page() && (int) $s['page'] === $id;
	$entry_id = $index ? absint( $_GET['ka_entry'] ?? 0 ) : 0;
	if ( $entry_id && ! authorized( $entry_id, 'list' ) ) {
		$entry_id = 0;
	}
	$preview = $entry_id || authorized( $id, 'preview' );
	$frame = authorized( $id, 'frame' ) && is_singular( SHOW );
	if ( $preview || $frame ) {
		nocache_headers();
		add_filter( 'wp_robots', 'wp_robots_no_robots' );
		add_filter( 'show_admin_bar', '__return_false' );
	}
	if ( $frame ) {
		return;
	}
	$item = $preview ? data( $id, WORKING ) : published( $id );
	if ( $index || in_array( $item['kind'] ?? '', array( 'show', 'book' ), true ) ) {
		add_action( 'wp_enqueue_scripts', __NAMESPACE__ . '\\style', 110 );
		add_filter( 'body_class', static function ( $classes ) {
			$classes[] = 'ka-page';
			return $classes;
		} );
		add_filter( 'template_include', static function () use ( $index, $preview, $item, $id, $entry_id ) {
			set_query_var( 'kilka_archive_view', compact( 'index', 'preview', 'item', 'id', 'entry_id' ) );
			return PATH . 'includes/view.php';
		}, 115 );
	} elseif ( is_singular( SHOW ) && $s['after'] && archive_url() && catalogue()['exhibitions'] ) {
		add_action( 'wp_enqueue_scripts', __NAMESPACE__ . '\\style', 110 );
		add_filter( 'the_content', static function ( $html ) use ( $id, $s ) {
			if ( in_the_loop() && is_main_query() && get_the_ID() === $id ) {
				$html .= '<nav class="ka-after"><a href="' . esc_url( archive_url( 'exhibitions' ) ) . '">' . esc_html( $s['after_label'] ) . arrow() . '</a></nav>';
			}
			return $html;
		}, 45 );
	}
}
add_action( 'wp', __NAMESPACE__ . '\\route' );

add_action( 'template_redirect', static function () {
	global $wp;
	// Keep the shared exhibition URL usable even when no current show is selected.
	if ( is_404() && function_exists( 'kilka_exhibitions_get_rewrite_slug' )
		&& kilka_exhibitions_get_rewrite_slug() === trim( (string) $wp->request, '/' ) ) {
		$url = live_url() ?: archive_url( catalogue()['exhibitions'] ? 'exhibitions' : '' );
		if ( $url ) {
			wp_safe_redirect( $url, 302 );
			exit;
		}
	}
}, 2 );

// Keep the editable sequence intact, but do not expose it in public feeds,
// rendered post content, excerpts or the exhibition REST representation.
function closed( $id ) {
	return $id && SHOW === get_post_type( $id ) && published( $id ) && ! authorized( $id, 'frame' );
}
function summary( $id ) {
	$item = published( $id );
	return wpautop( esc_html( $item['note'] ?? '' ) ) . '<p><a href="' . esc_url( get_permalink( $id ) ) . '">' . esc_html( title( $id, $item ) ) . '</a></p>';
}

add_filter( 'the_content', static function ( $html ) {
	return ! is_admin() && closed( get_the_ID() ) ? summary( get_the_ID() ) : $html;
}, 1 );
add_filter( 'get_the_excerpt', static function ( $excerpt, $post ) {
	return ! is_admin() && $post && closed( $post->ID ) ? ( published( $post->ID )['note'] ?? '' ) : $excerpt;
}, 5, 2 );
add_filter( 'rest_prepare_' . SHOW, static function ( $response, $post, $request ) {
	if ( 'edit' !== $request->get_param( 'context' ) && closed( $post->ID ) ) {
		$fields = $response->get_data();
		if ( isset( $fields['content'] ) ) {
			$fields['content'] = array( 'rendered' => summary( $post->ID ), 'protected' => false );
		}
		$response->set_data( $fields );
	}
	return $response;
}, 10, 3 );
