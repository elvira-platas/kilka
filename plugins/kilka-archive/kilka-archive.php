<?php
/**
 * Plugin Name: Kilka Archive
 * Description: Curate past exhibitions, reader stories and collections on a single WordPress page.
 * Version: 0.2.0
 * Author: Elvira (project owner)
 * Requires at least: 6.6
 * Requires PHP: 8.0
 * License: GPL-2.0-or-later
 * Text Domain: kilka-archive
 * Domain Path: /languages
 *
 * OpenAI Codex generated and tested the code. Elvira owns the project,
 * sets requirements, evaluates the results and decides what to publish.
 */
namespace Kilka\Archive;

defined( 'ABSPATH' ) || exit;

const VERSION  = '0.2.0';
const SETTINGS = 'kilka_archive_settings';
const RELEASE  = '_kilka_archive_release';
const WORKING  = '_kilka_archive_working';
const SHOW     = 'kilka_exhibition';
const INDEX    = 'kilka-archive';
const PATH     = __DIR__ . '/';

require_once PATH . 'includes/catalogue.php';
require_once PATH . 'includes/frontend.php';
if ( is_admin() ) {
	require_once PATH . 'includes/admin.php';
	require_once PATH . 'includes/actions.php';
}

function asset( $file ) {
	return plugins_url( 'assets/' . $file, __FILE__ );
}

function version( $file ) {
	return VERSION . '.' . filemtime( PATH . 'assets/' . $file );
}

add_action( 'init', static function () {
	load_plugin_textdomain( 'kilka-archive', false, dirname( plugin_basename( __FILE__ ) ) . '/languages' );

	// Keep the existing per-archive override local to this domain. Dates use the site locale.
	$language = get_option( SETTINGS, array() )['language'] ?? '';
	if ( 'ru' !== $language || 'ru_RU' === determine_locale() ) {
		return;
	}
	$name = 'kilka-archive-ru_RU.mo';
	$site = WP_LANG_DIR . '/plugins/' . $name;
	load_textdomain( 'kilka-archive', is_readable( $site ) ? $site : PATH . 'languages/' . $name );
}, 1 );
