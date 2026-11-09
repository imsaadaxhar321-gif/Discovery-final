(function () {
  'use strict';

  var config = {
    WHATSAPP_NUMBER: "923135438881", // TEMPORARY test number - replace with the real business number before launch
    PRETEND_PLAY_COMING_SOON: true, // set to false to launch the category
    DELIVERY_RANGE_TEXT: "3-5 working days", // TODO owner confirms
    RETURN_POLICY_SUMMARY: "TODO owner writes one short sentence", // TODO owner writes one short sentence
    RETURN_POLICY_URL: "#", // Existing returns/policy page if one exists, otherwise "#" (reported missing)
    SUPPORT_HOURS_TEXT: "TODO e.g. 10am-10pm" // TODO owner fills in
  };

  /**
   * Helper function to check if a value is unset, empty, or a TODO placeholder.
   * If a value contains TODO or matches default placeholder, returns true.
   */
  function isPlaceholder(val) {
    if (!val || typeof val !== 'string') return true;
    var trimmed = val.trim();
    if (trimmed === '' || trimmed === '923XXXXXXXXX') return true;
    if (trimmed.toUpperCase().indexOf('TODO') !== -1) return true;
    return false;
  }

  config.isPlaceholder = isPlaceholder;

  config.isWhatsAppValid = function () {
    return !isPlaceholder(config.WHATSAPP_NUMBER);
  };

  window.DiscoveryConfig = config;
})();
