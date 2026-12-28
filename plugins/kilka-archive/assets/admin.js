/* global wp */
( function () {
	'use strict';
	const screen = document.querySelector( '.ka-admin' );
	if ( ! screen ) return;

	screen.addEventListener( 'submit', event => {
		const message = event.submitter?.dataset.confirm;
		if ( message && ! window.confirm( message ) ) event.preventDefault();
	} );

	screen.querySelectorAll( '.ka-media' ).forEach( box => {
		const link = box.querySelector( 'a' );
		const image = link.querySelector( 'img' );
		const clear = box.querySelector( '[data-clear]' );
		const pick = box.querySelector( '[data-pick]' );
		const change = data => {
			box.querySelector( 'input' ).value = data?.id || 0;
			clear.disabled = link.hidden = ! data;
			if ( ! data ) {
				link.removeAttribute( 'href' );
				image?.removeAttribute( 'src' );
				return;
			}
			link.href = data.url;
			if ( image ) image.src = data.sizes?.medium?.url || data.url;
			else link.textContent = data.filename;
		};
		box.addEventListener( 'ka:media', event => change( event.detail ) );
		clear.addEventListener( 'click', () => change( null ) );
		pick.addEventListener( 'click', () => {
			const picker = wp.media( {
				title: box.querySelector( 'strong' ).textContent,
				library: { type: image ? 'image' : [ 'application/pdf', 'application/epub+zip' ] },
				multiple: false
			} );
			picker.on( 'select', () => change( picker.state().get( 'selection' ).first().toJSON() ) );
			picker.open();
			if ( picker.content.get()?.collection === undefined ) picker.content.mode( 'browse' );
		} );
	} );

	const format = screen.querySelector( '[name="hint_format"]' );
	if ( format ) {
		const text = screen.querySelector( '[data-hint-text]' );
		const updateHint = () => { text.hidden = format.value === 'arrow'; };
		format.addEventListener( 'change', updateHint );
		updateHint();
	}

	const list = document.getElementById( 'ka-contents' );
	if ( ! list ) return;
	const add = document.getElementById( 'ka-add' );
	add.disabled = false;
	add.addEventListener( 'click', () => {
		list.append( document.getElementById( 'ka-row' ).content.cloneNode( true ) );
		list.lastElementChild.querySelector( 'select' ).focus();
	} );
	list.addEventListener( 'click', event => {
		const button = event.target.closest( '[data-order]' );
		if ( ! button ) return;
		const row = button.closest( 'li' );
		const op = button.dataset.order;
		if ( op === 'remove' ) {
			row.remove();
			add.focus();
			return;
		}
		if ( op === 'up' ) row.previousElementSibling?.before( row );
		if ( op === 'down' ) row.nextElementSibling?.after( row );
		button.focus();
	} );
}() );
