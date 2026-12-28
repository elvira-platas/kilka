<?php
/** Localized reader UI without changing the language of other parts of the page. */
if ( ! defined( 'ABSPATH' ) ) { exit; }

add_action( 'init', function () {
	load_plugin_textdomain( 'kilka-reader', false, dirname( plugin_basename( __FILE__ ) ) . '/languages' );
}, 1 );

/** Text keeps its own language even when the controls use a fallback translation. */
function kilka_reader_text_language_attribute( $id ) {
	$language = kilka_reader_language( get_post_meta( $id, '_kilka_reader_language', true ) );
	return $language ? ' lang="' . esc_attr( $language ) . '"' : '';
}

/** Discover installed translations once, only on reading pages. Site copies take priority. */
function kilka_reader_catalogs() {
	static $catalogs;
	if ( isset( $catalogs ) ) {
		return $catalogs;
	}

	$catalogs = array();
	foreach ( array( WP_LANG_DIR . '/plugins', __DIR__ . '/languages' ) as $dir ) {
		foreach ( (array) glob( $dir . '/kilka-reader-*.mo' ) as $path ) {
			if ( preg_match( '/^kilka-reader-([a-z]{2,3}(?:_[a-zA-Z0-9]{2,8})*)\.mo$/D', basename( $path ), $matches ) ) {
				$tag = strtolower( str_replace( '_', '-', $matches[1] ) );
				if ( ! isset( $catalogs[ $tag ] ) && is_readable( $path ) ) {
					$catalogs[ $tag ] = $path;
				}
			}
		}
	}
	return $catalogs;
}

/** Prefer an exact language tag, then the same language in a different region. */
function kilka_reader_ui_locale( $document_language = null, $site_locale = null ) {
	if ( null === $document_language ) {
		$document_language = get_post_meta( get_queried_object_id(), '_kilka_reader_language', true );
	}
	if ( null === $site_locale ) {
		$site_locale = get_locale();
	}
	$catalogs = kilka_reader_catalogs();
	foreach ( array( $document_language, $site_locale ) as $candidate ) {
		$tag  = strtolower( str_replace( '_', '-', (string) $candidate ) );
		$base = explode( '-', $tag )[0];
		if ( isset( $catalogs[ $tag ] ) ) {
			return $tag;
		}
		if ( 'en' === $base ) {
			return 'en';
		}
		foreach ( $catalogs as $available => $path ) {
			if ( $base === explode( '-', $available )[0] ) {
				return $available;
			}
		}
	}
	return 'en';
}

function kilka_reader_ui_language( $document_language = null, $site_locale = null ) {
	return explode( '-', kilka_reader_ui_locale( $document_language, $site_locale ) )[0];
}

add_filter( 'gettext_kilka-reader', function ( $translation, $text ) {
	if ( is_admin() || ! did_action( 'wp' ) || ! kilka_reader_is_reading() ) {
		return $translation;
	}
	$locale = kilka_reader_ui_locale();
	if ( 'en' === $locale ) {
		return $text;
	}
	if ( $locale === strtolower( str_replace( '_', '-', determine_locale() ) ) ) {
		return $translation;
	}

	// A document can have a different language from the site, even without a core language pack.
	static $translations = array();
	if ( ! isset( $translations[ $locale ] ) ) {
		require_once ABSPATH . WPINC . '/pomo/mo.php';
		$translations[ $locale ] = new MO();
		$translations[ $locale ]->import_from_file( kilka_reader_catalogs()[ $locale ] );
	}
	return $translations[ $locale ]->translate( $text );
}, 10, 2 );
