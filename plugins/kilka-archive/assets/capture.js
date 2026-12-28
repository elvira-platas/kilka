/* global ajaxurl, kilkaCapture */
( function () {
	'use strict';
	const button = document.getElementById( 'ka-capture' );
	if ( ! button ) return;
	const form = button.form;
	button.disabled = false;
	const progress = document.getElementById( 'ka-progress' );
	const report = ( text, error = false ) => {
		progress.textContent = text;
		progress.classList.toggle( 'is-error', error );
	};
	const check = condition => {
		if ( ! condition ) throw new Error( kilkaCapture.failure );
	};
	const frameLoaded = frame => new Promise( ( resolve, reject ) => {
		const timer = setTimeout( () => reject( new Error( kilkaCapture.failure ) ), 45000 );
		frame.onload = () => { clearTimeout( timer ); resolve(); };
		frame.src = button.dataset.src;
		document.body.append( frame );
	} );

	// Match both layers of the exhibition shadow, including negative spread.
	function picture( ctx, image, box, css, scale ) {
		const layers = css.boxShadow.split( /,(?![^(]*\))/ ).reverse();
		for ( const layer of layers ) {
			const color = layer.match( /rgba?\([^)]+\)/ );
			if ( ! color ) continue;
			const [ x, y, blur, spread = 0 ] = layer.replace( color[ 0 ], '' ).trim().split( /\s+/ ).map( parseFloat );
			const w = box.width + 2 * spread, h = box.height + 2 * spread;
			if ( w <= 0 || h <= 0 ) continue;
			ctx.save();
			ctx.shadowOffsetX = x * scale;
			ctx.shadowOffsetY = y * scale;
			ctx.shadowBlur = blur * scale;
			ctx.shadowColor = color[ 0 ];
			ctx.fillRect( box.left - spread, box.top - spread, w, h );
			ctx.restore();
		}
		ctx.drawImage( image, box.x, box.y, box.width, box.height );
	}

	// Use the browser's own line breaks, alignment and rich-text positions.
	function textBlock( ctx, node ) {
		const doc = node.ownerDocument;
		const walker = doc.createTreeWalker( node, NodeFilter.SHOW_TEXT );
		const range = doc.createRange();
		const marker = doc.defaultView.getComputedStyle( node, '::before' );
		if ( marker.content !== 'none' && marker.display === 'block' ) {
			const box = node.getBoundingClientRect();
			ctx.save();
			ctx.fillStyle = marker.backgroundColor;
			ctx.globalAlpha = parseFloat( marker.opacity );
			ctx.fillRect( box.x + parseFloat( marker.marginLeft ), box.y, parseFloat( marker.width ), parseFloat( marker.height ) );
			ctx.restore();
		}
		while ( walker.nextNode() ) {
			const text = walker.currentNode;
			const css = doc.defaultView.getComputedStyle( text.parentElement );
			ctx.save();
			ctx.font = [ css.fontStyle, css.fontWeight, css.fontSize, css.fontFamily ].join( ' ' );
			ctx.fillStyle = css.color;
			ctx.textBaseline = 'middle';
			if ( css.letterSpacing !== 'normal' ) ctx.letterSpacing = css.letterSpacing;
			for ( const word of text.data.matchAll( /\S+/gu ) ) {
				range.setStart( text, word.index );
				range.setEnd( text, word.index + word[ 0 ].length );
				if ( range.getClientRects().length === 1 ) {
					const rect = range.getBoundingClientRect();
					ctx.fillText( word[ 0 ], rect.left, rect.top + rect.height / 2 );
				} else {
					let i = word.index;
					for ( const char of word[ 0 ] ) {
						range.setStart( text, i );
						i += char.length;
						range.setEnd( text, i );
						const rect = range.getBoundingClientRect();
						ctx.fillText( char, rect.left, rect.top + rect.height / 2 );
					}
				}
			}
			ctx.restore();
		}
	}

	async function encode( canvas ) {
		for ( const quality of [ 0.87, 0.77, 0.65 ] ) {
			const blob = await new Promise( resolve => canvas.toBlob( resolve, 'image/webp', quality ) );
			check( blob );
			if ( blob.type !== 'image/webp' ) {
				const jpeg = await new Promise( resolve => canvas.toBlob( resolve, 'image/jpeg', quality ) );
				if ( jpeg && jpeg.size <= Number( kilkaCapture.limit ) ) return jpeg;
			} else if ( blob.size <= Number( kilkaCapture.limit ) ) {
				return blob;
			}
		}
		throw new Error( kilkaCapture.size );
	}

	async function capture( phone, makeCover ) {
		const frame = document.createElement( 'iframe' );
		const width = phone ? 390 : 1440;
		frame.setAttribute( 'aria-hidden', 'true' );
		frame.tabIndex = -1;
		frame.style.cssText = 'position:fixed;top:0;left:-20000px;border:0;max-width:none;pointer-events:none;';
		frame.style.width = width + 'px';
		frame.style.height = ( phone ? 844 : 900 ) + 'px';
		try {
			await frameLoaded( frame );
			const doc = frame.contentDocument;
			const win = frame.contentWindow;
			// Other themes render the plugin's Sequence inside their own page layout.
			const main = doc.querySelector( 'main.kilka-exhibition' ) || doc.querySelector( '.kilka-exhibition-sequence' );
			check( main );
			doc.documentElement.style.overflow = 'hidden';
			const photos = Array.from( main.querySelectorAll( '.kilka-exhibition-image-space img' ) );
			check( photos.length && photos.length === main.querySelectorAll( '.kilka-exhibition-image-space' ).length );
			await Promise.all( photos.map( img => {
				img.loading = 'eager';
				return img.decode();
			} ) );
			await doc.fonts.ready;
			await new Promise( resolve => requestAnimationFrame( () => requestAnimationFrame( resolve ) ) );
			const nodes = [ ...main.querySelectorAll(
				'.kilka-exhibition-image-space img, .kilka-exhibition-text-space p, .kilka-exhibition-image-space figcaption, .kilka-exhibition-pause-space'
			) ].filter( node => node.tagName !== 'FIGCAPTION' || ( node.offsetWidth > 1 && node.offsetHeight > 1 ) );
			const boxes = nodes.map( node => node.getBoundingClientRect() );
			const top = Math.min( ...boxes.map( box => box.top ) );
			const bottom = Math.max( ...boxes.map( box => box.bottom ) );
			const pad = Math.max( phone ? 86 : 116, Math.floor( top - main.getBoundingClientRect().top ) );
			const height = Math.ceil( bottom - top + 2 * pad );
			const scale = Math.min( ( phone ? 540 : 760 ) / width, 15800 / height );
			if ( width * scale < 260 ) throw new Error( kilkaCapture.size );
			const canvas = doc.createElement( 'canvas' );
			canvas.width = Math.ceil( width * scale );
			canvas.height = Math.ceil( height * scale );
			const ctx = canvas.getContext( '2d', { alpha: false } );
			// A transparent Sequence inherits its backdrop from the surrounding page.
			const colors = [];
			for ( let node = main; node; node = node.parentElement ) {
				const color = win.getComputedStyle( node ).backgroundColor;
				if ( color !== 'rgba(0, 0, 0, 0)' ) colors.unshift( color );
				if ( color.startsWith( 'rgb(' ) ) break;
			}
			if ( ! colors.length || ! colors[ 0 ].startsWith( 'rgb(' ) ) colors.unshift( '#fff' );
			for ( const color of colors ) {
				ctx.fillStyle = color;
				ctx.fillRect( 0, 0, canvas.width, canvas.height );
			}
			ctx.scale( scale, scale );
			ctx.translate( 0, pad - top );
			ctx.imageSmoothingQuality = 'high';
			nodes.forEach( ( node, i ) => {
				if ( node.tagName === 'IMG' ) {
					check( node.naturalWidth && boxes[ i ].width && boxes[ i ].height );
					picture( ctx, node, boxes[ i ], win.getComputedStyle( node ), scale );
				} else if ( node.tagName !== 'DIV' ) {
					textBlock( ctx, node );
				}
			} );
			const files = { [ phone ? 'mobile' : 'scroll' ]: await encode( canvas ) };
			if ( makeCover ) {
				const first = photos[ 0 ];
				const ratio = Math.min( 1, 960 / Math.max( first.naturalWidth, first.naturalHeight ) );
				canvas.width = Math.round( first.naturalWidth * ratio );
				canvas.height = Math.round( first.naturalHeight * ratio );
				ctx.drawImage( first, 0, 0, canvas.width, canvas.height );
				files.cover = await encode( canvas );
			}
			return files;
		} finally {
			frame.remove();
		}
	}

	async function upload( role, blob ) {
		const data = new FormData();
		const id = form.elements.namedItem( 'item' ).value;
		data.set( 'action', 'kilka_archive_capture' );
		data.set( 'item', id );
		data.set( 'role', role );
		data.set( 'revision', button.dataset.revision );
		data.set( '_ajax_nonce', button.dataset.nonce );
		data.set( 'capture', blob, 'archive-' + id + '-' + role + ( blob.type === 'image/webp' ? '.webp' : '.jpg' ) );
		const response = await fetch( ajaxurl, { method: 'POST', body: data } );
		const result = await response.json();
		if ( ! result.success ) throw new Error( result.data || kilkaCapture.failure );
		return result.data;
	}

	button.addEventListener( 'click', async () => {
		const buttons = [ ...form.querySelectorAll( 'button:enabled' ) ];
		buttons.forEach( el => { el.disabled = true; } );
		report( kilkaCapture.busy );
		try {
			const mobile = form.elements.make_mobile.checked;
			const files = await capture( false, ! Number( form.elements.cover.value ) );
			if ( mobile ) Object.assign( files, await capture( true, false ) );
			const results = {};
			for ( const [ role, file ] of Object.entries( files ) ) results[ role ] = await upload( role, file );
			if ( ! mobile ) results.mobile = null;
			for ( const [ role, media ] of Object.entries( results ) ) {
				form.querySelector( '[data-type="' + role + '"]' ).dispatchEvent( new CustomEvent( 'ka:media', { detail: media } ) );
			}
			report( kilkaCapture.ready );
		} catch ( error ) {
			report( error instanceof DOMException ? kilkaCapture.failure : error.message || kilkaCapture.failure, true );
		} finally {
			buttons.forEach( el => { if ( ! el.hasAttribute( 'data-clear' ) ) el.disabled = false; } );
			form.querySelectorAll( '.ka-media' ).forEach( box => {
				box.querySelector( '[data-clear]' ).disabled = ! Number( box.querySelector( 'input' ).value );
			} );
		}
	} );
}() );
