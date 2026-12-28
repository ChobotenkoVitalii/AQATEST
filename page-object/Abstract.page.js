exports.AbstractPage = class AbstractPage {
    constructor(page) {
        this.page = page;
    }

    // Each page overrides this to wait for the content it needs.
    async waitUntilReady(){}

    async openPage(url){
        await this.page.goto(url);
        await this.waitUntilReady();
    }
}
