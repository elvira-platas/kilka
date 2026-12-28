/* global wp, kilkaCustomizerControls */
( function( api ) {
	'use strict';

	Object.keys( kilkaCustomizerControls ).forEach( function( id ) {
		var url = kilkaCustomizerControls[ id ];
		if ( ! url ) {
			return;
		}

		api.section( id, function( section ) {
			section.expanded.bind( function( expanded ) {
				if ( expanded && api.previewer && api.previewer.previewUrl && api.previewer.previewUrl.get() !== url ) {
					api.previewer.previewUrl.set( url );
				}
			} );
		} );
	} );

	// Show the exact pixel value and preview continuously while dragging.
	[ 'blog', 'archive' ].forEach( function( section ) {
		[ 'desktop', 'mobile' ].forEach( function( device ) {
			api.control( 'kilka_' + section + '_logo_' + device, function( control ) {
				control.deferred.embedded.done( function() {
					var slider = control.container.find( 'input[type="range"]' );
					var output = document.createElement( 'output' );
					output.textContent = control.setting.get();
					control.container.find( '.customize-control-title' ).append( ' ', output );
					slider.css( 'width', '100%' ).on( 'input', function() {
						control.setting.set( Number( this.value ) );
					} );
					control.setting.bind( function( value ) {
						output.textContent = value;
					} );
				} );
			} );
		} );
	} );
}( wp.customize ) );
