const{AbstractPage} = require('./Abstract.page');

export class BascketPage extends AbstractPage {
    constructor(page) {
        super(page);
        this.totalValue = page.locator('[id="cart-total"]');
        this.checkoutButton = page.locator('[id="cart-checkout-button"]');
    }
    itemName(productId){
        return this.page.locator(`[id="cart-item-name-${productId}"]`);
    }
    itemPrice(productId){
        return this.page.locator(`[id="cart-item-price-${productId}"]`);
    }
    decreaseButton(productId){
        return this.page.locator(`[id="cart-item-decrease-${productId}"]`);
    }
    increaseButton(productId){
        return this.page.locator(`[id="cart-item-increase-${productId}"]`);
    }
    async goToCheckoutPage(){
        await this.checkoutButton.click();
        await this.page.waitForURL('/checkout');
    }
}
