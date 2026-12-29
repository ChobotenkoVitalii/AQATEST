import {AbstractPage} from './Abstract.page';

export class CheckoutPage extends AbstractPage {
    constructor(page){
        super(page);
        this.cardNumberField = page.getByPlaceholder('Card Number (16 digits)');
        this.totalPayment = page.getByText('Total Payment:');
        this.payNowBtn = page.getByRole('button', {name:'Pay Now'});
        this.cardDate = page.getByPlaceholder('MM/YY');
        this.cardCVV = page.getByPlaceholder('CVV (3 digits)');
        this.successOrder = page.getByText('✅ Payment Successful!');
        this.myAccountBtn = page.locator('[href="/account"]');

    }   
    async fillPaymentData(cardNumber, cardDate, cardCvv){
    await this.cardNumberField.fill(cardNumber);
    await this.cardNumberField.press('Enter');
    await this.cardDate.fill(cardDate);
    await this.cardCVV.fill(cardCvv);
    await this.payNowBtn.click();
  }
  async goToMyAccount(){
   await this.myAccountBtn.click();
  }
}