<?php
namespace Kilka\Archive;
defined( 'ABSPATH' ) || exit;

function field( $name ) {
	$value = $_POST[ $name ] ?? '';
	return is_string( $value ) ? sanitize_text_field( wp_unslash( $value ) ) : '';
}

function stop( $message ) {
	wp_die( esc_html( $message ), '', array( 'response' => 400, 'back_link' => true ) );
}

function finish( $tab, $id = 0, $result = 'saved' ) {
	wp_safe_redirect( add_query_arg( 'result', $result, editor_url( $tab, $id ) ) );
	exit;
}

function allowed( $id ) {
	return $id && current_user_can( 'edit_post', $id ) && current_user_can( 'manage_options' );
}

function can_use_archive_page( $id ) {
	return allowed( $id ) && visible( $id ) && ! reader( $id )
		&& ! get_post_meta( $id, '_kilka_archive_collection', true ) && ! data( $id ) && ! data( $id, WORKING )
		&& ! in_array( $id, array( (int) get_option( 'page_on_front' ), (int) get_option( 'page_for_posts' ) ), true );
}

function setup_archive() {
	$s = settings();
	$page = absint( field( 'page_id' ) );
	if ( ! $page && field( 'create' ) ) {
		$existing = get_page_by_path( 'archive' );
		if ( $existing ) {
			if ( isset( public_pages( 'page' )[ $existing->ID ] ) ) {
				stop( __( 'A page already exists at /archive/. Select it from the list.', 'kilka-archive' ) );
			}
			stop( __( 'The address /archive/ is in use. Check the page at that address or choose another published page.', 'kilka-archive' ) );
		}
		$page = wp_insert_post( wp_slash( array(
			'post_title' => __( 'Archive', 'kilka-archive' ), 'post_type' => 'page',
			'post_name' => 'archive', 'post_status' => 'publish', 'comment_status' => 'closed',
		) ), true );
		if ( is_wp_error( $page ) ) {
			stop( $page->get_error_message() );
		}
	}
	if ( ! can_use_archive_page( $page ) ) {
		stop( __( 'Choose a published archive page.', 'kilka-archive' ) );
	}
	$s['page'] = $page;
	$s['live'] = absint( field( 'live' ) );
	if ( $s['live'] && ! visible( $s['live'], SHOW ) ) {
		stop( __( 'Choose a published exhibition.', 'kilka-archive' ) );
	}
	foreach ( array( 'after', 'books_first', 'hint', 'hint_count' ) as $key ) {
		$s[ $key ] = (int) (bool) field( $key );
	}
	foreach ( array( 'after_label', 'exhibitions', 'issues' ) as $key ) {
		// Store only author-supplied labels so the defaults follow language changes.
		$s[ $key ] = field( $key );
		if ( '' === $s[ $key ] ) {
			unset( $s[ $key ] );
		}
	}
	$format = field( 'hint_format' );
	$s['hint_format'] = in_array( $format, array( 'text_arrow', 'arrow', 'text' ), true ) ? $format : 'text_arrow';
	$s['hint_text'] = field( 'hint_text' );
	$s['language'] = 'ru' === field( 'language' ) ? 'ru' : '';
	update_option( SETTINGS, $s );
	finish( 'settings' );
}

function add_issue() {
	if ( 'story' === field( 'kind' ) ) {
		$id = absint( field( 'story' ) );
		if ( ! allowed( $id ) || ! reader( $id ) || ! visible( $id ) ) {
			stop( __( 'Choose a public story in Reader.', 'kilka-archive' ) );
		}
	} else {
		$name = field( 'name' );
		if ( ! $name ) {
			stop( __( 'Enter a collection title.', 'kilka-archive' ) );
		}
		$id = wp_insert_post( wp_slash( array(
			'post_title' => $name, 'post_name' => sanitize_title( $name ), 'post_type' => 'page',
			'post_status' => 'draft', 'comment_status' => 'closed',
		) ), true );
		if ( is_wp_error( $id ) ) {
			stop( $id->get_error_message() );
		}
		update_post_meta( $id, '_kilka_archive_collection', 1 );
	}
	if ( ! data( $id ) && ! data( $id, WORKING ) ) {
		update_post_meta( $id, WORKING, array( 'kind' => reader( $id ) ? 'story' : 'book' ) );
	}
	finish( 'edit', $id, 'created' );
}

function kind( $id ) {
	if ( SHOW === get_post_type( $id ) ) {
		return 'show';
	}
	if ( reader( $id ) ) {
		return 'story';
	}
	if ( 'page' === get_post_type( $id ) && get_post_meta( $id, '_kilka_archive_collection', true ) ) {
		return 'book';
	}
	return '';
}

function payload( $id ) {
	$item = array(
		'kind' => kind( $id ), 'title' => field( 'title' ), 'cover' => absint( field( 'cover' ) ),
		'start' => field( 'start' ), 'end' => field( 'end' ), 'alt' => field( 'alt' ),
		'scroll' => absint( field( 'scroll' ) ), 'mobile' => absint( field( 'mobile' ) ),
		'note' => sanitize_textarea_field( wp_unslash( (string) ( $_POST['note'] ?? '' ) ) ),
		'stories' => wp_parse_id_list( (array) ( $_POST['stories'] ?? array() ) ),
		'file' => absint( field( 'file' ) ), 'revision' => fingerprint( $id ), 'scheduled' => false,
	);
	if ( 'show' === $item['kind'] ) {
		$item['text_position'] = 'left' === field( 'text_position' ) ? 'left' : 'top';
	}
	$item['stories'] = array_values( array_filter( $item['stories'] ) );
	return $item;
}

function problem( $id, $item ) {
	$show = 'show' === $item['kind'];
	if ( ! date_ok( $item['end'] ) || ( $show && ! date_ok( $item['start'] ) ) ) {
		return $show ? __( 'Enter the first and last days of the exhibition.', 'kilka-archive' ) : __( 'Enter a publication date.', 'kilka-archive' );
	}
	if ( $show && $item['start'] > $item['end'] ) {
		return __( 'The exhibition cannot end before it starts.', 'kilka-archive' );
	}
	if ( ! image( $item['cover'] ) ) {
		return __( 'Select a cover.', 'kilka-archive' );
	}
	if ( $show ) {
		if ( ! visible( $id, SHOW ) ) {
			return __( 'Publish the exhibition first.', 'kilka-archive' );
		}
		if ( ! image( $item['scroll'] ) ) {
			return __( 'Prepare the main scroll or select one from the Media Library.', 'kilka-archive' );
		}
		if ( $item['mobile'] && ! image( $item['mobile'] ) ) {
			return __( 'The phone scroll is unavailable. Replace it or remove it.', 'kilka-archive' );
		}
		foreach ( array( $item['scroll'], $item['mobile'] ) as $scroll ) {
			if ( ! $scroll ) {
				continue;
			}
			$meta = wp_get_attachment_metadata( $scroll );
			if ( ! empty( $meta['width'] ) && $meta['width'] > 1200 ) {
				return __( 'Use a reduced scroll up to 1200 pixels wide.', 'kilka-archive' );
			}
			$hash = get_post_meta( $scroll, '_kilka_archive_revision', true );
			$original = published( $id );
			if ( $hash && $hash !== fingerprint( $id ) && ! in_array( $scroll, array( $original['scroll'] ?? 0, $original['mobile'] ?? 0 ), true ) ) {
				return __( 'The exhibition has changed. Capture it again.', 'kilka-archive' );
			}
		}
	} elseif ( 'book' === $item['kind'] ) {
		if ( ! $item['stories'] ) {
			return __( 'Add at least one story to the table of contents.', 'kilka-archive' );
		}
		if ( contents( $item ) !== $item['stories'] ) {
			return __( 'Use only published, unprotected Reader pages in the contents.', 'kilka-archive' );
		}
	} elseif ( ! visible( $id ) || ! reader( $id ) ) {
		return __( 'The story is not public.', 'kilka-archive' );
	}
	if ( $item['file'] && ! download( $item['file'] ) ) {
		return __( 'Select a PDF or EPUB.', 'kilka-archive' );
	}
	return '';
}

add_action( 'admin_post_kilka_archive', static function () {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'You do not have permission to manage this archive.', 'kilka-archive' ), '', 403 );
	}
	$id = absint( field( 'item' ) );
	check_admin_referer( 'kilka_archive_' . $id );
	$mode = field( 'mode' );
	if ( 'settings' === $mode ) {
		setup_archive();
	}
	if ( 'add' === $mode ) {
		add_issue();
	}
	if ( ! allowed( $id ) || ! kind( $id ) || $id === (int) settings()['page'] ) {
		stop( __( 'This entry cannot be edited.', 'kilka-archive' ) );
	}
	$show = 'show' === kind( $id );
	$old = data( $id );
	if ( 'withdraw' === $mode ) {
		if ( ! $old || ( $show && ! get_post_field( 'post_content', $id ) ) ) {
			stop( __( 'There is no original exhibition to restore.', 'kilka-archive' ) );
		}
		if ( $show ) {
			$notice = published( $id ) ? 'reopened' : 'closing_canceled';
		} elseif ( 'book' === kind( $id ) ) {
			$notice = 'collection_withdrawn';
			$result = wp_update_post( array( 'ID' => $id, 'post_status' => 'draft' ), true );
			if ( is_wp_error( $result ) ) {
				stop( $result->get_error_message() );
			}
		} else {
			$notice = 'story_withdrawn';
		}
		if ( ! data( $id, WORKING ) ) {
			update_post_meta( $id, WORKING, wp_slash( $old ) );
		}
		delete_post_meta( $id, RELEASE );
		delete_post_meta( $id, '_kilka_archive_closed' );
		finish( $show ? 'shows' : 'issues', 0, $notice );
	}
	if ( 'discard' === $mode && ( $old || 'book' !== kind( $id ) ) ) {
		delete_post_meta( $id, WORKING );
		if ( ! $old ) {
			finish( $show ? 'shows' : 'issues', 0, 'discarded' );
		}
		finish( 'edit', $id, 'discarded' );
	}
	if ( ! in_array( $mode, array( 'save', 'preview', 'overview', 'publish', 'schedule' ), true ) ) {
		stop( __( 'Unknown action.', 'kilka-archive' ) );
	}
	$item = payload( $id );
	update_post_meta( $id, WORKING, wp_slash( $item ) );
	if ( 'save' === $mode ) {
		finish( 'edit', $id );
	}
	if ( 'overview' === $mode && archive_url() ) {
		$url = add_query_arg( array( 'ka_entry' => $id, 'ka_list' => wp_create_nonce( 'ka_list_' . $id ) ), archive_url() );
		wp_safe_redirect( $url . '#ka-item-' . $id );
		exit;
	}
	if ( 'preview' === $mode ) {
		wp_safe_redirect( 'story' === $item['kind'] ? get_permalink( $id ) : preview_link( $id ) );
		exit;
	}
	$error = problem( $id, $item );
	if ( ! archive_url() ) {
		$error = __( 'Select the archive page in Settings first.', 'kilka-archive' );
	}
	if ( ! $error && 'schedule' === $mode ) {
		if ( ! $show || $item['end'] < current_time( 'Y-m-d' ) || published( $id ) ) {
			$error = __( 'Select today or a future date for the last day.', 'kilka-archive' );
		}
		$item['scheduled'] = true;
	}
	if ( $error ) {
		set_transient( 'ka_error_' . get_current_user_id() . '_' . $id, $error, 180 );
		finish( 'edit', $id, 'error' );
	}
	// Publish a complete immutable snapshot in one post-meta update.
	update_post_meta( $id, RELEASE, wp_slash( $item ) );
	if ( data( $id ) !== $item ) {
		stop( __( 'Could not save the entry.', 'kilka-archive' ) );
	}
	if ( 'book' === kind( $id ) && 'draft' === get_post_status( $id ) ) {
		$result = wp_update_post( array( 'ID' => $id, 'post_status' => 'publish' ), true );
		if ( is_wp_error( $result ) ) {
			delete_post_meta( $id, RELEASE );
			stop( $result->get_error_message() );
		}
	}
	delete_post_meta( $id, WORKING );
	delete_post_meta( $id, '_kilka_archive_closed' );
	finish( 'edit', $id, $item['scheduled'] ? 'scheduled' : 'published' );
} );

add_action( 'wp_ajax_kilka_archive_capture', static function () {
	$id = absint( field( 'item' ) );
	check_ajax_referer( 'ka_capture_' . $id );
	if ( ! allowed( $id ) || ! current_user_can( 'upload_files' ) || ! visible( $id, SHOW )
		|| field( 'revision' ) !== fingerprint( $id ) ) {
		wp_send_json_error( __( 'Save the exhibition first and reload the page.', 'kilka-archive' ), 403 );
	}
	$role = field( 'role' );
	$file = $_FILES['capture'] ?? array();
	$size = isset( $file['tmp_name'] ) ? wp_getimagesize( $file['tmp_name'] ) : false;
	if ( ! in_array( $role, array( 'scroll', 'mobile', 'cover' ), true ) || ! $size || $size[0] > 1200 || $size[1] > 16000
		|| ! in_array( $size['mime'], array( 'image/jpeg', 'image/webp' ), true ) ) {
		wp_send_json_error( __( 'Check the capture size and image format.', 'kilka-archive' ), 400 );
	}
	require_once ABSPATH . 'wp-admin/includes/image.php';
	require_once ABSPATH . 'wp-admin/includes/file.php';
	require_once ABSPATH . 'wp-admin/includes/media.php';
	add_filter( 'big_image_size_threshold', '__return_false' );
	if ( 'cover' !== $role ) {
		add_filter( 'intermediate_image_sizes_advanced', '__return_empty_array' );
	}
	$media = media_handle_upload( 'capture', $id, array( 'post_title' => get_the_title( $id ) . ' · ' . $role ) );
	if ( is_wp_error( $media ) ) {
		wp_send_json_error( $media->get_error_message(), 400 );
	}
	update_post_meta( $media, '_kilka_archive_revision', fingerprint( $id ) );
	wp_send_json_success( array( 'id' => $media, 'url' => image( $media ) ) );
} );
