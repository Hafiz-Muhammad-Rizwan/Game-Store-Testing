import json
import pytest
from playwright.sync_api import expect
from pages.admin_page import AdminPage
from models.game_model import shadow_blade


def mock_json(page, pattern, payload, status=200, delete_payload=None):
    def handler(route):
        data=delete_payload if route.request.method=='DELETE' and delete_payload else payload
        route.fulfill(status=status,content_type='application/json',body=json.dumps(data))
    page.route(pattern,handler)


@pytest.mark.admin
def test_admin_logout_clears_token(page):
    mock_json(page,'**/api/products**',[]); admin=AdminPage(page); admin.open(); page.evaluate("localStorage.setItem('token','test-token')")
    admin.button('Log out').click(); expect(page).to_have_url(__import__('re').compile('/login$')); expect.poll(lambda: page.evaluate("localStorage.getItem('token')")).to_be(None)


@pytest.mark.admin
def test_list_delete_products(page):
    mock_json(page,'**/api/products**',[{'Product_Name':'Shadow Blade'}],delete_payload={'message':'Product deleted successfully'})
    admin=AdminPage(page); admin.open(); expect(admin.text('Shadow Blade')).to_be_visible(); admin.button('Delete').click(); expect(page.get_by_role('status')).to_contain_text('Product deleted')


@pytest.mark.admin
def test_add_product(page):
    mock_json(page,'**/api/addproducts',{'message':'Product added successfully'},201); admin=AdminPage(page); admin.open('/admin/products/new')
    for label,value in [('Product name','Test Adventure'),('Price','12.50'),('Description','Test description'),('Image path','/Game21.jpg'),('Genre','Adventure'),('Inventory quantity','10')]: admin.field(label).fill(value)
    admin.submit('Add product'); expect(page.get_by_role('status')).to_contain_text('Product added successfully')


@pytest.mark.admin
def test_edit_product(page):
    mock_json(page,'**/api/getproducts',[{'id':1,'name':'Shadow Blade'}]); mock_json(page,'**/api/updateproducts/1',{'message':'Product updated successfully'})
    admin=AdminPage(page); admin.open('/admin/products/edit'); page.get_by_label('Product',exact=True).select_option('1')
    for label,value in [('Price','30.00'),('Description','Updated description'),('Image path','/Game21.jpg'),('Genre','Action'),('Inventory quantity','8')]: admin.field(label).fill(value)
    admin.submit('Update product'); expect(page.get_by_role('status')).to_contain_text('Product updated successfully')


@pytest.mark.admin
def test_list_delete_users(page):
    mock_json(page,'**/api/users/**',[],delete_payload={'message':'User deleted successfully'}); mock_json(page,'**/api/users',[{'User_Name':'Player One','User_Email':'player@example.test','User_Role':'User'}])
    admin=AdminPage(page); admin.open('/admin/users'); expect(admin.text('player@example.test')).to_be_visible(); admin.button('Delete').click()
    expect(page.get_by_role('status')).to_contain_text('User deleted'); expect(page.get_by_text('Password')).to_have_count(0)


@pytest.mark.admin
def test_update_user(page):
    mock_json(page,'**/api/users',[{'User_Name':'Player One','User_Email':'player@example.test','User_Role':'User'}]); mock_json(page,'**/api/users/**',{'message':'User updated successfully'})
    admin=AdminPage(page); admin.open('/admin/users/edit?email=player%40example.test'); page.get_by_label('Select user').select_option('player@example.test')
    page.get_by_label('Name').fill('Player Two'); page.get_by_label('Role').select_option('Admin'); page.get_by_role('button',name='Update user').click()
    expect(page.get_by_role('status')).to_contain_text('User updated')


@pytest.mark.admin
def test_filter_purchase_history(page):
    mock_json(page,'**/api/Purchase-History*',[{'Purchase_Date':'2026-01-01','Item_Name':'Shadow Blade','User_Email':'player@example.test','Amount':29.99}])
    admin=AdminPage(page); admin.open('/admin/purchases'); expect(page.get_by_text('Shadow Blade')).to_be_visible()
    page.get_by_label('Game title').fill('Shadow'); page.get_by_role('button',name='Apply filters').click(); expect(page.get_by_text('player@example.test')).to_be_visible()
