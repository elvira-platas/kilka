/* global wp, jQuery */
/**
 * File customizer.js.
 *
 * Theme Customizer enhancements for a better user experience.
 *
 * Contains handlers to make Theme Customizer preview reload changes asynchronously.
 */

( function( $ ) {
	[ 'blog', 'archive' ].forEach( function( section ) {
		[ 'desktop', 'mobile' ].forEach( function( device ) {
			wp.customize( 'kilka_' + section + '_logo_' + device, function( setting ) {
				setting.bind( function( value ) {
					var logo = document.querySelector( '.kilka-' + section + '-logo' );
					if ( logo ) {
						logo.style.setProperty( '--kilka-logo-' + device, Number( value ) + 'px' );
					}
				} );
			} );
		} );
	} );

	// WordPress stores the visibility checkbox in header_textcolor.
	wp.customize.when( 'blogname', 'blogdescription', 'header_textcolor', function( title, description, color ) {
		function updateVisibility() {
			var hidden = 'blank' === color.get();
			$( '#masthead .site-title' ).prop( 'hidden', hidden || ! title.get().trim() );
			$( '#masthead .site-description' ).prop( 'hidden', hidden || ! description.get().trim() );
		}

		title.bind( function( to ) {
			$( '#masthead .site-title a' ).text( to );
			updateVisibility();
		} );
		description.bind( function( to ) {
			$( '#masthead .site-description' ).text( to );
			updateVisibility();
		} );
		color.bind( updateVisibility );
	} );
}( jQuery ) );
