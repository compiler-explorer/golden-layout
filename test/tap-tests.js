import { describe, it, expect, vi, afterEach } from 'vitest';
import { cdp } from 'vitest/browser';
import { testTools } from './test-tools.js';
// The buttons have no size without the stylesheet.
import '../src/less/goldenlayout-base.less';

function wait( ms ) {
	return new Promise( function( resolve ) {
		setTimeout( resolve, ms );
	} );
}

/**
 * Taps the middle of an element with real touch input, so that Chrome decides
 * which mouse and click events follow and which element each of them hits.
 */
async function tap( element ) {
	var rect = element.getBoundingClientRect(),
		frame = window.frameElement.getBoundingClientRect(),
		scale = frame.width / window.innerWidth,
		clicked = vi.fn();

	window.addEventListener( 'click', clicked, true );
	await cdp().send( 'Input.dispatchTouchEvent', {
		type: 'touchStart',
		touchPoints: [ {
			x: frame.left + ( rect.left + rect.width / 2 ) * scale,
			y: frame.top + ( rect.top + rect.height / 2 ) * scale
		} ]
	} );
	await wait( 50 );
	await cdp().send( 'Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] } );
	await testTools.waitsFor( function() {
		return clicked.mock.calls.length > 0;
	}, 'the click that ends the tap' );
	window.removeEventListener( 'click', clicked, true );
}

function component( title ) {
	return { type: 'component', componentName: 'testComponent', title: title };
}

function titles( layout ) {
	return layout.root.getItemsByType( 'component' ).map( function( item ) {
		return item.config.title;
	} );
}

describe( 'a tap on a control acts once, on that control', function(){
	var layout;

	afterEach( function(){
		layout.destroy();
	} );

	it( 'closes only the tapped stack when the next one moves under the finger', async function(){
		layout = testTools.createLayout( {
			content: [ { type: 'column', content: [ component( 'a' ), component( 'b' ), component( 'c' ) ] } ]
		} );

		await tap( layout.root.contentItems[ 0 ].contentItems[ 0 ].header.closeButton.element[ 0 ] );

		expect( titles( layout ) ).toEqual( [ 'b', 'c' ] );
	} );

	it( 'closes only the tapped tab when the next one moves under the finger', async function(){
		layout = testTools.createLayout( {
			content: [ { type: 'stack', content: [ component( 'a' ), component( 'b' ), component( 'c' ) ] } ]
		} );

		await tap( layout.root.contentItems[ 0 ].header.tabs[ 0 ].closeElement[ 0 ] );

		expect( titles( layout ) ).toEqual( [ 'b', 'c' ] );
	} );

	it( 'closes a background tab without activating it', async function(){
		layout = testTools.createLayout( {
			content: [ { type: 'stack', content: [ component( 'a' ), component( 'b' ) ] } ]
		} );
		var stack = layout.root.contentItems[ 0 ],
			activated = vi.fn();
		stack.on( 'activeContentItemChanged', activated );

		await tap( stack.header.tabs[ 1 ].closeElement[ 0 ] );

		expect( titles( layout ) ).toEqual( [ 'a' ] );
		expect( activated.mock.calls.map( function( call ) {
			return call[ 0 ].config.title;
		} ) ).not.toContain( 'b' );
	} );

	it( 'still maximises a stack', async function(){
		layout = testTools.createLayout( { content: [ component( 'a' ) ] } );
		var stack = layout.root.contentItems[ 0 ];

		await tap( stack.header.controlsContainer.find( '.lm_maximise' )[ 0 ] );

		expect( stack.isMaximised ).toBe( true );
	} );
} );
