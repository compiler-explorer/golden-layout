import { describe, it, expect, vi } from 'vitest';
import { testTools } from './test-tools.js';

function boundEvents( target ) {
	return Object.keys( $._data( target, 'events' ) || {} );
}

describe( 'windows are watched for closing without the deprecated unload event', function(){
	var layout, browserPopout;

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

	it( 'opens a popout', function(){
		browserPopout = layout.root.getItemsById( 'componentA' )[ 0 ].popout();

		expect( layout.openPopouts.length ).toBe( 1 );
		expect( boundEvents( browserPopout.getWindow() ) ).toContain( 'beforeunload' );
		expect( boundEvents( browserPopout.getWindow() ) ).not.toContain( 'unload' );
	} );

	it( 'notices that the popout was closed', async function(){
		var closed = vi.fn(),
			popoutWindow = browserPopout.getWindow();
		browserPopout.on( 'closed', closed );
		await testTools.waitsFor( function(){
			return popoutWindow.location.href !== 'about:blank' &&
				popoutWindow.document.readyState === 'complete';
		}, 'the popout to load' );
		await testTools.waitsFor( function(){
			return boundEvents( popoutWindow ).indexOf( 'pagehide' ) !== -1;
		}, 'the popout to be watched for pagehide' );
		// Longer than the 50ms by which 'closed' is delayed.
		await new Promise( function( resolve ){
			setTimeout( resolve, 100 );
		} );
		expect( closed ).not.toHaveBeenCalled();

		popoutWindow.close();

		await testTools.waitsFor( function(){
			return closed.mock.calls.length > 0 && layout.openPopouts.length === 0;
		}, 'the popout to be reported closed' );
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
