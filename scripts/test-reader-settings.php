<?php
/** Run on a disposable test site: wp eval-file scripts/test-reader-settings.php --user=admin (Reader active). */
if ( ! defined( 'ABSPATH' ) || ! function_exists( 'kilka_reader_intro_settings' ) || ! current_user_can( 'edit_pages' ) ) {
	throw new RuntimeException( 'Load WordPress with Reader active and a user who can edit pages.' );
}
$original_post = $_POST;
$original_request = $_REQUEST;
$document = wp_insert_post( array(
	'post_type' => 'page', 'post_status' => 'draft', 'post_title' => 'Reader settings regression test',
	'meta_input' => array( '_wp_page_template' => KILKA_READER_TEMPLATE ),
), true );
if ( is_wp_error( $document ) ) { throw new RuntimeException( $document->get_error_message() ); }
$redirect_stop = new RuntimeException( 'Expected settings redirect.' );
$stop_redirect = function ( $url ) use ( $redirect_stop, &$redirect_url ) {
	$redirect_url = $url;
	throw $redirect_stop;
};
add_filter( 'wp_redirect', $stop_redirect );
try {
	// WordPress passes an array as the second argument of a meta box callback.
	ob_start();
	kilka_reader_meta_box( get_post( $document ), array( 'id' => 'kilka-reader' ) );
	$box = ob_get_clean();
	if ( false === strpos( $box, esc_url( kilka_reader_admin_url( $document ) ) ) || false !== strpos( $box, 'name="kilka_reader_' ) ) {
		throw new RuntimeException( 'The page editor should link to Reader without duplicating settings fields.' );
	}
	ob_start();
	kilka_reader_meta_box( get_post( $document ), true );
	$form = ob_get_clean();
	if ( false === strpos( $form, 'name="kilka_reader_language"' ) || false === strpos( $form, 'name="kilka_reader_publication"' ) ) {
		throw new RuntimeException( 'The Reader form must retain both fields.' );
	}
	$save = function ( $fields ) use ( $document, $redirect_stop, &$redirect_url ) {
		$_POST = wp_slash( array_merge( array(
			'document' => $document,
			'_wpnonce' => wp_create_nonce( 'kilka_reader_settings_' . $document ),
		), $fields ) );
		$_REQUEST = $_POST;
		try {
			do_action( 'admin_post_kilka_reader_settings' );
			throw new RuntimeException( 'Settings handler did not redirect.' );
		} catch ( RuntimeException $error ) {
			if ( $error !== $redirect_stop ) { throw $error; }
		}
		return $redirect_url;
	};
	$text = 'Папка C:\\Books; literal \\n; "quoted"; apostrophe\'s; slash \\"';
	foreach ( array( $text, $text . ' — saved again' ) as $expected ) {
		$save( array(
			'kilka_intro' => array( 'title' => $expected, 'author' => $expected, 'line' => $expected ),
		) );
		$stored = get_post_meta( $document, '_kilka_reader_intro', true );
		foreach ( array( 'title', 'author', 'line' ) as $key ) {
			if ( $stored[$key] !== $expected ) { throw new RuntimeException( 'Saved text changed: ' . $key ); }
		}
	}
	echo "PASS Reader settings preserve backslashes, quotes and Unicode on initial save and update.\n";
	foreach ( array(
		array( 'ru_RU', 'ru-RU', 'saved' ),
		array( 'de-DE', 'de-DE', 'saved' ),
		array( 'ru_RU', 'ru-RU', 'saved' ),
		array( 'ru__RU', 'ru-RU', 'invalid_language' ),
		array( '   ', '', 'saved' ),
	) as $case ) {
		list( $input, $expected, $notice ) = $case;
		$url = $save( array( 'kilka_intro' => array( 'title' => $notice ), 'kilka_reader_language' => $input ) );
		if ( get_post_meta( $document, '_kilka_reader_language', true ) !== $expected ||
			add_query_arg( $notice, 1, kilka_reader_admin_url( $document ) ) !== $url ||
			kilka_reader_intro_settings( $document )['title'] !== $notice ) {
			throw new RuntimeException( 'Incorrect language, notice or cover after saving ' . $input );
		}
	}
	echo "PASS Reader sidebar link, settings form, language tags, invalid input and clearing.\n";
} finally {
	remove_filter( 'wp_redirect', $stop_redirect );
	$_POST = $original_post;
	$_REQUEST = $original_request;
	wp_delete_post( $document, true );
}
