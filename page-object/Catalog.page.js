const {AbstractPage} = require('./Abstract.page');

export class CatalogPage extends AbstractPage {
    constructor(page) {
        super(page);
        this.basketCount = page.locator('[id="cart-count"]');
        this.productImages = page.locator('[id^="product-image-"]');
    }
    addButton(productId){
        return this.page.locator(`[id="product-add-${productId}"]`);
    }
    productName(productId){
        return this.page.locator(`[id="product-name-${productId}"]`);
    }
    productPrice(productId){
        return this.page.locator(`[id="product-price-${productId}"]`);
    }
    async waitUntilReady(){
        await this.productImages.first().waitFor();
        // Images are still loading when page.goto() returns.
        await this.page.waitForFunction(() => [...document.images].every((image) => image.complete));
    }
    async addToCart(productId){
        await this.addButton(productId).click();
    }
    async getProductInfo(productId){
        return {
            name: await this.productName(productId).innerText(),
            price: await this.productPrice(productId).innerText(),
        };
    }
    async gotoBasket(){
        await this.basketCount.click();
    }
}
