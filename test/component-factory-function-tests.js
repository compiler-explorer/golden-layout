import { describe, it, expect } from 'vitest';

function createLayout() {
	return new window.GoldenLayout( {
		content: [ {
			type: 'row',
			content: [ {
				type: 'component',
				componentName: 'arrowComponent',
				componentState: { text: 'from an arrow' }
			}, {
				type: 'component',
				componentName: 'classComponent'
			} ]
		} ]
	} );
}

describe( 'registers components with factory functions', function() {

	var layout, factory, calls = [], arrowInstance = { kind: 'arrow' };

	it( 'creates a layout with an arrow-function factory and a class', function() {
		layout = createLayout();

		factory = ( container, state ) => {
			calls.push( { container: container, state: state } );
			container.getElement().text( state.text );
			return arrowInstance;
		};
		layout.registerComponentFactoryFunction( 'arrowComponent', factory );

		class ClassComponent {
			constructor( container ) {
				container.getElement().text( 'from a class' );
			}
		}

		layout.registerComponent( 'classComponent', ClassComponent );
		layout.init();
	} );

	it( 'calls the factory once, with the container and state', function() {
		expect( calls.length ).toBe( 1 );
		expect( calls[ 0 ].container instanceof window.lm.container.ItemContainer ).toBe( true );
		expect( calls[ 0 ].state.text ).toBe( 'from an arrow' );
		expect( calls[ 0 ].state.componentName ).toBe( 'arrowComponent' );
	} );

	it( 'uses the factory return value as the instance', function() {
		var arrowItem = layout.root.getItemsByFilter( function( item ) {
			return item.componentName === 'arrowComponent';
		} )[ 0 ];
		expect( arrowItem.instance ).toBe( arrowInstance );
		expect( arrowItem.element.text() ).toBe( 'from an arrow' );
	} );

	it( 'still constructs classes registered with registerComponent', function() {
		var classItem = layout.root.getItemsByFilter( function( item ) {
			return item.componentName === 'classComponent';
		} )[ 0 ];
		expect( classItem.instance.constructor.name ).toBe( 'ClassComponent' );
		expect( classItem.element.text() ).toBe( 'from a class' );
	} );

	it( 'calls the factory again for components added later', function() {
		layout.root.contentItems[ 0 ].addChild( {
			type: 'component',
			componentName: 'arrowComponent',
			componentState: { text: 'added later' }
		} );
		expect( calls.length ).toBe( 2 );
		expect( calls[ 1 ].state.text ).toBe( 'added later' );
	} );

	it( 'returns the factory from getComponent', function() {
		expect( layout.getComponent( 'arrowComponent' ) ).toBe( factory );
	} );

	it( 'refuses to register a name twice, whichever way it was registered', function() {
		expect( function() {
			layout.registerComponent( 'arrowComponent', function() {} );
		} ).toThrow( 'Component arrowComponent is already registered' );
		expect( function() {
			layout.registerComponentFactoryFunction( 'classComponent', () => ( {} ) );
		} ).toThrow( 'Component classComponent is already registered' );
	} );

	it( 'refuses a factory that is not a function', function() {
		expect( function() {
			layout.registerComponentFactoryFunction( 'notAFunction', {} );
		} ).toThrow( 'Please register a factory function' );
	} );

	it( 'destroys the layout', function() {
		layout.destroy();
	} );
} );

describe( 'registerComponent still uses new', function() {

	it( 'throws for an arrow function, as before', function() {
		var layout = createLayout();
		layout.registerComponent( 'arrowComponent', () => ( {} ) );
		layout.registerComponent( 'classComponent', function() {} );
		expect( function() {
			layout.init();
		} ).toThrow( TypeError );
		layout.destroy();
	} );
} );
