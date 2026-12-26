lm.controls.HeaderButton = function( header, label, cssClass, action ) {
	this._header = header;
	this.element = $( '<li></li>' ).attr( { 'class': cssClass, title: label } );
	this._header.on( 'destroy', this._$destroy, this );
	this._action = action;
	// Not touchstart: the action can move another button under the finger, and
	// the click that ends the tap would then land on that one.
	this.element.on( 'click', this._action );
	this._header.controlsContainer.append( this.element );
};

lm.utils.copy( lm.controls.HeaderButton.prototype, {
	_$destroy: function() {
		this.element.off();
		this.element.remove();
	}
} );