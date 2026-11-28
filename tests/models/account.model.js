class AccountModel {
  constructor({ name = '', email, password, role = 'User' }) {
    this.name = name;
    this.email = email;
    this.password = password;
    this.role = role;
  }

  static admin() { return new AccountModel({ name: 'Admin', email: 'admin@example.test', password: 'correct-horse', role: 'Admin' }); }
  static player() { return new AccountModel({ name: 'Player One', email: 'player@example.test', password: 'secure-password' }); }
}
module.exports = { AccountModel };
