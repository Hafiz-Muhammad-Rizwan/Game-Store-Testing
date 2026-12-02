import json
import re
import pytest
from playwright.sync_api import expect
from pages.account_page import AccountPage
from models.account_model import admin_account, player_account


def mock_json(page, endpoint, payload, status=200):
    page.route(f'**/api/{endpoint}', lambda route: route.fulfill(status=status, content_type='application/json', body=json.dumps(payload)))


@pytest.mark.account
def test_admin_login_routes_to_dashboard(page):
    mock_json(page,'login',{'success':True,'token':'test-token','username':'Admin','role':'Admin'})
    mock_json(page,'products**',[])
    account=AccountPage(page); user=admin_account(); account.open(); account.fill_login(user.email,user.password); account.submit_login()
    expect(page).to_have_url(re.compile('/admin$')); expect(page.get_by_role('heading',name='Manage products')).to_be_visible()


@pytest.mark.account
def test_invalid_login_error(page):
    mock_json(page,'login',{'success':False,'message':'Invalid credentials'})
    account=AccountPage(page); account.open(); account.fill_login('player@example.test','wrong-password'); account.submit_login()
    expect(account.status).to_contain_text('Invalid credentials')


@pytest.mark.account
def test_signup_success(page):
    mock_json(page,'signup',{'success':True,'message':'Sign up successful'},201)
    account=AccountPage(page); user=player_account(); account.open('/signup'); account.fill_signup(user.name,user.email,user.password)
    page.get_by_role('button',name=re.compile('create account',re.I)).click(); expect(account.status).to_contain_text('Account created')


@pytest.mark.account
def test_signup_email_validation(page):
    page.goto('/signup'); page.get_by_label('Player name').fill('Player One'); page.get_by_label('Email address').fill('not-an-email'); page.get_by_label('Password').fill('secure-password')
    page.get_by_role('button',name=re.compile('create account',re.I)).click(); expect(page.get_by_label('Email address')).to_have_attribute('type','email')


@pytest.mark.account
def test_request_otp_preserves_email(page):
    mock_json(page,'send-otp',{'success':True,'message':'OTP sent'})
    account=AccountPage(page); page.goto('/forgot-password'); account.fill_recovery_email('player@example.test'); page.get_by_role('button',name=re.compile('continue',re.I)).click()
    expect(page).to_have_url(re.compile('/verify-otp\\?email=')); expect(page.locator('#email')).to_have_value('player@example.test')


@pytest.mark.account
def test_verify_otp_preserves_email(page):
    mock_json(page,'verify-otp',{'success':True,'message':'OTP verified'})
    account=AccountPage(page); page.goto('/verify-otp?email=player%40example.test'); account.fill_otp('123456'); page.get_by_role('button',name=re.compile('continue',re.I)).click()
    expect(page).to_have_url(re.compile('/reset-password\\?email=')); expect(page.get_by_label('Email address')).to_have_value('player@example.test')


@pytest.mark.account
def test_reset_password_success(page):
    mock_json(page,'reset-password',{'success':True,'message':'Password reset successfully'})
    page.goto('/reset-password?email=player%40example.test'); expect(page.get_by_label('Email address')).to_have_value('player@example.test')
    page.get_by_label('New password').fill('new-secure-password'); page.get_by_label('Confirm password').fill('new-secure-password'); page.get_by_role('button',name='Continue').click()
    expect(page.get_by_role('status')).to_contain_text('Password reset successfully')
