/* ============================================================================
 * DISCOVERY — Header Logo Pupil Tracking
 * ----------------------------------------------------------------------------
 * Isolated module for the interactive logo pupil effect (see HEADER-LOGO.md).
 * Desktop only: on touch devices the pupil stays at its resting position.
 * Safe to remove entirely if something breaks.
 * ==========================================================================*/
(function () {
  'use strict';

  // Native geometry from HEADER-LOGO.md (base image at 900x231).
  var EYE_CENTER_X = 437;
  var EYE_CENTER_Y = 101;
  var EYE_RADIUS = 64;
  var PUPIL_W = 131;
  var PUPIL_H = 85;

  var pupil = null;
  var logoBase = null;

  function isTouchDevice() {
    return ('ontouchstart' in window) || navigator.maxTouchPoints > 0 ||
      window.matchMedia('(hover: none)').matches;
  }

  function init() {
    pupil = document.getElementById('discovery-logo-pupil');
    logoBase = document.getElementById('discovery-logo-base');
    if (!pupil || !logoBase) return;
    if (isTouchDevice()) return; // keep pupil static at rest on touch devices

    document.addEventListener('mousemove', onMouseMove);
  }

  function onMouseMove(e) {
    if (!pupil || !logoBase) return;

    var header = logoBase.closest('header') || document.getElementById('site-header');
    var insideHeader = false;
    if (header) {
      var hr = header.getBoundingClientRect();
      insideHeader = e.clientX >= hr.left && e.clientX <= hr.right &&
                     e.clientY >= hr.top && e.clientY <= hr.bottom;
    }

    if (!insideHeader) {
      // Ease back to rest (transition defined in CSS).
      pupil.style.transform = 'translate(0px, 0px)';
      return;
    }

    var lr = logoBase.getBoundingClientRect();
    var scale = lr.width / 900;
    var centerX = lr.left + EYE_CENTER_X * scale;
    var centerY = lr.top + EYE_CENTER_Y * scale;

    var dx = e.clientX - centerX;
    var dy = e.clientY - centerY;
    var angle = Math.atan2(dy, dx);

    // Clamp travel so the pupil never leaves the eye circle:
    // radius minus roughly half the pupil's own width/height.
    var maxTravel = Math.max(0, (EYE_RADIUS - (PUPIL_W / 2)) * scale);
    var moveDist = Math.min(Math.sqrt(dx * dx + dy * dy), maxTravel);

    pupil.style.transform =
      'translate(' + (Math.cos(angle) * moveDist).toFixed(2) + 'px, ' +
                     (Math.sin(angle) * moveDist).toFixed(2) + 'px)';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
