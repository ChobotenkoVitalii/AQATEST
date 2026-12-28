const {AbstractPage} = require('./Abstract.page');

export class CatalogPage extends AbstractPage {
    constructor(page) {
        super(page);
        this.coffeeMachineProduct = page.locator('[id="product-add-6"]');
        this.tabletProduct = page.locator('[id="product-add-5"]');
        this.basketCount = page.locator('[id="cart-count"]');
        this.productImages = page.locator('[id^="product-image-"]');

        this.tabletName = page.locator('[id="product-name-5"]');
        this.coffeeMachineName = page.locator('[id="product-name-6"]');

        this.tabletPrice = page.locator('[id="product-price-5"]');
        this.coffeeMachinePrice = page.locator('[id="product-price-6"]');
    }
    async waitUntilReady(){
        await this.productImages.first().waitFor();
        // Images are still loading when page.goto() returns.
        await this.page.waitForFunction(() => [...document.images].every((image) => image.complete));
    }
    async selectProduct(){
        await this.coffeeMachineProduct.click({timeout:2000});
        await this.tabletProduct.click({timeout:2000});
        await this.basketCount.waitFor();
        const itemsInfo = await this.getProductInfo();
        return itemsInfo;
    }
    async gotoBasket(){
        await this.basketCount.click();
    }
    async getProductInfo(){
        return {
            firstProduct:{
                name: await this.tabletName.innerText(),
                price: await this.tabletPrice.innerText(),
            },

            secondProduct:{
                name: await this.coffeeMachineName.innerText(),
                price: await this.coffeeMachinePrice.innerText(),
            }
        }
    }
}