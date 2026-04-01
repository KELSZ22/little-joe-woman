class CartGoalWidget extends HTMLElement {
  connectedCallback() {
    this.render();
    this.observeCartDrawerItems();
    document.addEventListener("currencyChange", () => this.fetchAndRender());
  }

  render() {
    this.innerHTML = `
      <div class="cart-goal-widget">
        <div id="free-shipping-text">🛍 Add more to unlock free shipping!</div>
        <div class="progress-bar">
          <div class="bar" id="free-shipping-bar"></div>
          <div class="marker" id="shipping-marker"></div>
        </div>
        <div id="free-gift-text" class="mt-4">🎁 Add more to receive a free gift!</div>
        <div class="progress-bar">
          <div class="bar" id="free-gift-bar"></div>
          <div class="marker" id="gift-marker"></div>
        </div>
      </div>
    `;
    this.fetchAndRender();
  }

  async fetchAndRender() {
    const goals = {
      baseCurrency: "USD",
      freeShipping: 200,
      freeGift: 400,
    };

    const currentCurrency =
      Shopify?.currency?.active ||
      document.documentElement.getAttribute("data-currency") ||
      goals.baseCurrency;

    const cart = await fetch("/cart.js").then((res) => res.json());
    const total = cart.total_price / 100;

    let conversionRate = 1;

    if (currentCurrency !== goals.baseCurrency) {
      try {
        const url = `https://open.er-api.com/v6/latest/${goals.baseCurrency}`;
        const res = await fetch(url);
        const data = await res.json();
        if (data.result === "success") {
          conversionRate = data.rates[currentCurrency];
        } else {
          console.warn("Currency conversion failed:", data);
        }
      } catch (err) {
        console.error("Currency API error:", err);
      }
    }

    console.log(conversionRate);

    const shippingGoal = goals.freeShipping * conversionRate;
    const giftGoal = goals.freeGift * conversionRate;
    const maxGoal = Math.max(shippingGoal, giftGoal);

    const formatMoney = (amt) =>
      new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: currentCurrency,
      }).format(amt);

    // Free Shipping
    const shippingText = this.querySelector("#free-shipping-text");
    const shippingBar = this.querySelector("#free-shipping-bar");
    const shippingMarker = this.querySelector("#shipping-marker");

    if (total >= shippingGoal) {
      shippingText.textContent = "🎉 You received free shipping!";
      shippingBar.style.width = "100%";
    } else {
      shippingText.textContent = `Spend ${formatMoney(
        shippingGoal - total
      )} more to get free shipping`;
      shippingBar.style.width = `${(total / shippingGoal) * 100}%`;
    }
    shippingMarker.style.left = `${(shippingGoal / maxGoal) * 100}%`;

    // Free Gift
    const giftText = this.querySelector("#free-gift-text");
    const giftBar = this.querySelector("#free-gift-bar");
    const giftMarker = this.querySelector("#gift-marker");

    if (total >= giftGoal) {
      giftText.textContent = "🎉 You will receive a free gift!";
      giftBar.style.width = "100%";
    } else {
      giftText.textContent = `Spend ${formatMoney(
        giftGoal - total
      )} more to receive free gift`;
      giftBar.style.width = `${(total / giftGoal) * 100}%`;
    }
    giftMarker.style.left = `${(giftGoal / maxGoal) * 100}%`;
  }

  observeCartDrawerItems() {
    const target =
      document.querySelector("cart-drawer-items") ||
      document.querySelector("#cart-drawer-items");
    if (!target) return;

    const observer = new MutationObserver(() => this.fetchAndRender());

    observer.observe(target, {
      childList: true,
      subtree: true,
      attributes: true,
    });
  }
}

customElements.define("cart-goal-widget", CartGoalWidget);
