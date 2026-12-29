import {test} from '@playwright/test';
import {newUser1} from '../data/testData';
import {RegisterPage} from '../page-object/Register.page';
import {LoginPage} from '../page-object/Login.page';


test('setup:login and save storage state', async ({ page, context }) => {
        const registerPage = new RegisterPage(page);
        const loginPage = new LoginPage(page);
    
    
        await test.step('Open login page', async() => {
        await registerPage.openLoginPage();
      })
      
        await test.step('Register new user', async() => {
        await registerPage.fillRegistrrationFrom(newUser1);
      })
      
        await test.step('Login with created user', async() => {
        await loginPage.login(newUser1.email, newUser1.password);
      })

        await test.step('Save storage state', async() => {
        await context.storageState({ path: 'playwright/.auth/storageState.json' });
    })
})