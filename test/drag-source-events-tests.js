import { describe, it, expect } from 'vitest';
import { testTools } from './test-tools.js';

describe( 'drag sources emit drag events for every drag', function() {

	var layout, dragSrc, dragSource, events = [];

	function drag() {
		var mouse = $.Event( 'mousedown' );
		mouse.pageX = dragSrc.position().left;
		mouse.pageY = dragSrc.position().top;
		mouse.button = 0;
		dragSrc.trigger( mouse );

		mouse = $.Event( 'mousemove' );
		mouse.pageX = dragSrc.position().left + 50;
		mouse.pageY = dragSrc.position().top + 50;
		dragSrc.trigger( mouse );

		dragSrc.trigger( 'mouseup' );
	}

	it( 'creates a layout and a drag source', function() {
		layout = testTools.createLayout( {
			content: [ {
				type: 'stack',
				content: [ {
					type: 'component',
					componentState: { html: '<div id="dragsource"></div>' },
					componentName: 'testComponent'
				} ]
			} ]
		} );
		dragSrc = layout.root.contentItems[ 0 ].element.find( '#dragsource' );
		expect( dragSrc.length ).toBe( 1 );

		dragSource = layout.createDragSource( dragSrc, function() {
			return {
				type: 'component',
				componentState: { html: '<div class="dragged"></div>' },
				componentName: 'testComponent'
			};
		} );
		dragSource.on( 'dragStart', function() {
			events.push( 'dragStart:' + $( '.dragged' ).length );
		} );
		dragSource.on( 'dragStop', function() {
			events.push( 'dragStop' );
		} );
	} );

	it( 'emits dragStart after creating the item, then dragStop', function() {
		drag();
		expect( events ).toEqual( [ 'dragStart:1', 'dragStop' ] );
	} );

	// The DragListener behind a drag source is replaced after each drag, which used to strand anyone
	// listening to it after the first drag.
	it( 'keeps emitting on later drags', function() {
		drag();
		expect( events ).toEqual( [ 'dragStart:1', 'dragStop', 'dragStart:2', 'dragStop' ] );
	} );

	it( 'destroys the layout', function() {
		layout.destroy();
	} );
} );
