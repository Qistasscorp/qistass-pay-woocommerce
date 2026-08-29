/**
 * Qistass Pay for WooCommerce — popup checkout.
 *
 * Intercepts WooCommerce's own checkout submission via the official,
 * gateway-scoped `checkout_place_order_qistass_pay` event (only fires when
 * this gateway is the selected payment method — zero effect on any other
 * gateway on this store) and opens a popup instead of letting WooCommerce
 * do its normal full-page redirect.
 *
 * Does NOT touch process_payment() or any other PHP order-creation logic —
 * calls the exact same wc-ajax=checkout endpoint WooCommerce's own
 * checkout.js would have called, so the server-side result (order status,
 * amount, everything already tested) is identical either way. This only
 * changes what happens with the resulting `redirect` URL on the client.
 */
jQuery(function ($) {
  'use strict';

  var GATEWAY_ID = 'qistass_pay';
  var checkoutForm = $('form.checkout');

  if (!checkoutForm.length || typeof wc_checkout_params === 'undefined') {
    return;
  }

  function openPopup(w, h) {
    w = w || 480;
    h = h || 720;
    var left = (window.screenX || window.screenLeft || 0) + ((window.outerWidth || screen.width) - w) / 2;
    var top = (window.screenY || window.screenTop || 0) + ((window.outerHeight || screen.height) - h) / 2;
    try {
      return window.open(
        'about:blank',
        'qistass_pay_checkout',
        'width=' + w + ',height=' + h + ',left=' + left + ',top=' + top +
        ',resizable=yes,scrollbars=yes,toolbar=no,menubar=no,location=no,status=no'
      );
    } catch (e) {
      return null;
    }
  }

  // `redirect_url` returned by process_payment() already has the plugin's
  // own callback_url embedded as a `?callback=` query param (Qistass Pay's
  // own checkout page reads this to know where to send the browser back to
  // after the customer finishes there). Reusing it here lets the *parent*
  // tab land on the real, verified order-received page — instead of
  // guessing whether the popup itself ever got there.
  function extractCallbackUrl(redirectUrl) {
    try {
      return new URL(redirectUrl).searchParams.get('callback');
    } catch (e) {
      return null;
    }
  }

  function watchPopup(popup, onDone) {
    var timer = setInterval(function () {
      var finished = false;
      var returnedUrl = null;

      if (!popup || popup.closed) {
        finished = true;
      } else {
        try {
          var href = popup.location.href;
          if (href && href.indexOf(window.location.origin) === 0) {
            returnedUrl = href;
            popup.close();
            finished = true;
          }
        } catch (e) {
          // Still cross-origin on pay.qistass.com — keep waiting.
        }
      }

      if (finished) {
        clearInterval(timer);
        onDone(returnedUrl);
      }
    }, 500);
  }

  // Same error-rendering convention WooCommerce's own core checkout.js uses
  // on the `checkout_error` event — reused here directly so a failed
  // payment attempt looks identical to how it always has, just triggered by
  // our own AJAX call instead of the default one.
  function showCheckoutError(messageHtml) {
    checkoutForm.removeClass('processing').unblock();
    checkoutForm.find('.woocommerce-NoticeGroup-checkout, .woocommerce-error, .woocommerce-message').remove();

    if (messageHtml) {
      checkoutForm.prepend(
        '<div class="woocommerce-NoticeGroup woocommerce-NoticeGroup-checkout">' + messageHtml + '</div>'
      );
      $('html, body').animate({ scrollTop: checkoutForm.offset().top - 100 }, 1000);
    }
  }

  // IMPORTANT: WooCommerce's own checkout.js calls
  // `checkout_form.triggerHandler('checkout_place_order_' + gateway, [...])`
  // — triggerHandler() does NOT bubble up the DOM (unlike .trigger()), so
  // this must be bound directly on the form element itself, not
  // document.body, or it silently never fires. Cost real debugging time to
  // find — worth remembering for any future WooCommerce checkout JS hook.
  checkoutForm.on('checkout_place_order_' + GATEWAY_ID, function () {
    // Must open synchronously, inside this real click-triggered handler, or
    // the browser's popup blocker kills it — same rule as the standalone
    // JS SDK button.
    var popup = openPopup();

    checkoutForm.addClass('processing').block({
      message: null,
      overlayCSS: { background: '#fff', opacity: 0.6 }
    });

    $.ajax({
      type: 'POST',
      url: wc_checkout_params.checkout_url,
      data: checkoutForm.serialize(),
      dataType: 'json',
      success: function (result) {
        checkoutForm.removeClass('processing').unblock();

        if (!result) {
          if (popup && !popup.closed) popup.close();
          $(document.body).trigger('update_checkout');
          return;
        }

        if (result.result === 'success' && result.redirect) {
          if (popup && !popup.closed) {
            var callbackUrl = extractCallbackUrl(result.redirect);

            popup.location.href = result.redirect;
            popup.focus();
            watchPopup(popup, function () {
              // Navigate the PARENT tab to the real callback URL once the
              // popup is done — regardless of *why* it's done (customer
              // clicked through Qistass Pay's own "return" step, or just
              // closed the tab on the receipt screen without an automatic
              // redirect ever happening, or backed out early). This always
              // runs the plugin's existing, already-tested
              // handle_callback() (verifies with the API, then redirects to
              // the real WooCommerce order-received/on-hold page) — a plain
              // reload() previously left the shopper looking at the
              // *checkout* page again instead, even after a real successful
              // payment, since nothing had actually told the parent tab
              // where the finished order lives.
              if (callbackUrl) {
                window.location.href = callbackUrl;
              } else {
                window.location.reload();
              }
            });
          } else {
            // Popup blocked (or an in-app webview that doesn't support
            // popups) — fall back to exactly what would have happened
            // without this override at all.
            window.location = result.redirect;
          }
          return;
        }

        if (popup && !popup.closed) popup.close();

        if (result.result === 'failure') {
          showCheckoutError(result.messages);
          return;
        }

        showCheckoutError(null);
      },
      error: function () {
        if (popup && !popup.closed) popup.close();
        checkoutForm.removeClass('processing').unblock();
        showCheckoutError(null);
      }
    });

    return false; // Tell WooCommerce we're handling submission ourselves.
  });
});
