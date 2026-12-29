import {expect, test} from '@playwright/test';
import {cardData, productIds} from '../data/testData';


import {CatalogPage} from '../page-object/Catalog.page';
import {BascketPage} from '../page-object/Bascket.page';
import {CheckoutPage} from '../page-object/Checkout.page';
import {MyAccountPage} from '../page-object/MyAccount.page';
import {LoginPage} from '../page-object/Login.page';

test.describe('e2e: order flow', () => {

  test.beforeAll(async()=>{
    console.log('Before all: prepare test data');
    console.log('Before all: generate users');
    console.log('Before all: ready');
  })

  test.beforeEach(async({page})=>{
    console.log('Before Each: open catalog page');
    await page.goto('/');
  })

  test.afterAll(async()=>{
    console.log('After all: clean up test data');
  })

test('Create user, login, order 2 items, payment', async ({ page }) => {
  const catalogPage = new CatalogPage(page);
  const checkoutPage = new CheckoutPage(page);
  const myAccountPage = new MyAccountPage(page);
  const basketPage = new BascketPage(page);
  const loginPage = new LoginPage(page);

  let tablet;
  let coffeeMachine;
  let expectedTotal;

  await test.step('Add tablet and coffee machine to the cart', async() => {
    tablet = await catalogPage.getProductInfo(productIds.tablet);
    coffeeMachine = await catalogPage.getProductInfo(productIds.coffeeMachine);
    await catalogPage.addToCart(productIds.tablet);
    await catalogPage.addToCart(productIds.coffeeMachine);
    // Item prices are whole dollars ("$420"), totals end in ".00".
    const [tabletPrice, coffeeMachinePrice] = [tablet, coffeeMachine].map(({ price }) => Number(price.replace(/\D/g, '')));
    expectedTotal = `$${tabletPrice + coffeeMachinePrice}.00`;
  })
  
  await test.step('Verify basket count(visible, qty)', async() => {
    await expect(catalogPage.basketCount).toBeVisible();
    await expect(catalogPage.basketCount).toContainText('2',{timeout:3000});
  })
  
  await test.step('Go to basket', async() => {
    await catalogPage.gotoBasket();
  })
  
  await test.step('Verify product details in basket', async() => {
    await expect(basketPage.itemName(productIds.tablet)).toHaveText(tablet.name);
    await expect(basketPage.itemPrice(productIds.tablet)).toHaveText(tablet.price);
    await expect(basketPage.itemName(productIds.coffeeMachine)).toHaveText(coffeeMachine.name);
    await expect(basketPage.itemPrice(productIds.coffeeMachine)).toHaveText(coffeeMachine.price);
  })

  await test.step('Verify total price', async() => {
    await expect(basketPage.totalValue).toHaveText(`Total: ${expectedTotal}`);
  })
  
  await test.step('Go to checkout page', async() => {
    await basketPage.goToCheckoutPage();
  })
  
  await test.step('Fill payment data and submit payment', async() => {
    await checkoutPage.fillPaymentData(cardData.cardNumber, cardData.cardDate, cardData.cardCvv); 
  })
  
  await test.step('Verify succesfull order', async() => {
    await expect(checkoutPage.successOrder).toBeVisible({timeout: 8000});
    await expect(checkoutPage.page).toHaveURL('/checkout');
  })
  
  await test.step('Go to My Account page', async() => {
    await checkoutPage.goToMyAccount();
    await expect(checkoutPage.page).toHaveURL('/account');
  })
  
  await test.step('Verify total amount in My Account page', async() => {
    await expect(myAccountPage.totalAmountFiled).toHaveText(`Total Amount: ${expectedTotal}`);
  })
  
  await test.step('Verify item list in My Account page', async() => {
    await expect(myAccountPage.items).toHaveCount(2);
    await expect(myAccountPage.items.filter({ hasText: tablet.name })).toBeVisible();
    await expect(myAccountPage.items.filter({ hasText: coffeeMachine.name })).toBeVisible();
    await expect(myAccountPage.logoutButton).toBeEnabled();
    await expect(myAccountPage.editButton).toBeEnabled();
  })
  await test.step('Logout', async() => {
    await myAccountPage.logout();
  })

  await test.step('Verify user is logged out', async() => {
    await expect(page).toHaveURL('/login');
    await expect(loginPage.loginBtn).toBeVisible();
    // The account page must no longer open without a session.
    await page.goto('/account');
    await expect(page).toHaveURL('/login');
  })
  })
})