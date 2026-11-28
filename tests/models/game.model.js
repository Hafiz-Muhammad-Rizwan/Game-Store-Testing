class GameModel {
  constructor({ id, name, genre, price, image = '/Game21.jpg', quantity = 1 }) {
    this.ID = id;
    this.Product_Name = name;
    this.Genre = genre;
    this.Price = price;
    this.Image_Path = image;
    this.quantity = quantity;
  }

  static shadowBlade() { return new GameModel({ id: 1, name: 'Shadow Blade', genre: 'Action', price: 29.99 }); }
}
module.exports = { GameModel };
