import { describe, it, expect, vi } from 'vitest';
import { testTools } from './test-tools.js';

function boundEvents( target ) {
	return Object.keys( $._data( target, 'events' ) || {} );
}

function isLoading( popoutWindow ) {
	return popoutWindow.location.href === 'about:blank' || popoutWindow.document.readyState !== 'complete';
}

describe( 'windows are watched for closing without the deprecated unload event', function(){
	var layout;

	// Pops out a component of its own, so that each spec has one to open.
	function openPopout() {
		var stack = layout.root.contentItems[ 0 ];
		stack.addChild( { type: 'component', componentName: 'testComponent' } );
		return stack.contentItems[ stack.contentItems.length - 1 ].popout();
	}

	it( 'creates a layout', function(){
		layout = testTools.createLayout( {
			content: [ {
				type: 'stack',
				content: [
					{ type: 'component', componentName: 'testComponent', id: 'componentA' },
					{ type: 'component', componentName: 'testComponent', id: 'componentB' }
				]
			} ]
		} );

		expect( boundEvents( window ) ).toContain( 'beforeunload' );
		expect( boundEvents( window ) ).not.toContain( 'unload' );
	} );

	it( 'does not watch popouts for unload', function(){
		var popoutWindow = openPopout().getWindow();

		expect( boundEvents( popoutWindow ) ).toContain( 'beforeunload' );
		expect( boundEvents( popoutWindow ) ).toContain( 'pagehide' );
		expect( boundEvents( popoutWindow ) ).not.toContain( 'unload' );
		popoutWindow.close();
	} );

	describe.each( [ 'beforeunload', 'pagehide' ] )( 'with only %s', function( eventName ){
		var otherEvent = eventName === 'pagehide' ? 'beforeunload' : 'pagehide';

		it( 'notices that a loaded popout was closed, and not before', async function(){
			var closed = vi.fn(),
				browserPopout = openPopout(),
				popoutWindow = browserPopout.getWindow();
			$( popoutWindow ).off( otherEvent );
			browserPopout.on( 'closed', closed );
			await testTools.waitsFor( function(){
				return isLoading( popoutWindow ) === false;
			}, 'the popout to load' );
			// Longer than the 50ms by which 'closed' is delayed.
			await new Promise( function( resolve ){
				setTimeout( resolve, 100 );
			} );
			expect( closed ).not.toHaveBeenCalled();

			popoutWindow.close();

			await testTools.waitsFor( function(){
				return closed.mock.calls.length === 1 && layout.openPopouts.indexOf( browserPopout ) === -1;
			}, 'the popout to be reported closed' );
		} );
	} );

	it( 'notices on pagehide that a popout was closed before it loaded', async function(){
		var closed = vi.fn(),
			loaded = vi.fn(),
			browserPopout = openPopout(),
			popoutWindow = browserPopout.getWindow();
		$( popoutWindow ).off( 'beforeunload' ).on( 'load', loaded );
		browserPopout.on( 'closed', closed );
		await testTools.waitsFor( function(){
			return popoutWindow.location.href !== 'about:blank';
		}, 'the popout to start loading' );

		expect( isLoading( popoutWindow ) ).toBe( true );
		popoutWindow.close();

		await testTools.waitsFor( function(){
			return closed.mock.calls.length === 1 && layout.openPopouts.indexOf( browserPopout ) === -1;
		}, 'the popout to be reported closed' );
		expect( loaded ).not.toHaveBeenCalled();
	} );

	it.each( [ 'beforeunload', 'pagehide' ] )( 'closes popouts on %s if configured to', function( eventName ){
		var close = vi.fn();
		layout.openPopouts.push( { close: close } );

		layout.config.settings.closePopoutsOnUnload = false;
		window.dispatchEvent( new Event( eventName ) );
		expect( close ).not.toHaveBeenCalled();

		layout.config.settings.closePopoutsOnUnload = true;
		window.dispatchEvent( new Event( eventName ) );
		expect( close ).toHaveBeenCalledTimes( 1 );

		layout.openPopouts.pop();
	} );

	it( 'stops listening when the layout is destroyed', function(){
		layout.destroy();
		expect( boundEvents( window ) ).not.toContain( 'beforeunload' );
		expect( boundEvents( window ) ).not.toContain( 'pagehide' );
	} );
} );
