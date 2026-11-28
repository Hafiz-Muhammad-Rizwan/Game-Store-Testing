-- Select the target database/schema in your MySQL client before running this file.
-- Locally select Testing; on FreeSQL select the provisioned sql12841680 database.
-- CREATE DATABASE and USE are intentionally omitted for hosted accounts without those privileges.
-- This script also creates TestSearchCases for TEST_DATA_SOURCE=mysql.

CREATE TABLE IF NOT EXISTS USERS (
  User_Id INT AUTO_INCREMENT PRIMARY KEY,
  -- 191 utf8mb4 characters fit the 767-byte InnoDB index limit on older MySQL.
  User_Email VARCHAR(191) NOT NULL UNIQUE,
  User_Password VARCHAR(255) NOT NULL,
  User_Name VARCHAR(255) NOT NULL,
  User_Role VARCHAR(32) NOT NULL DEFAULT 'User'
);

CREATE TABLE IF NOT EXISTS Products (
  ID INT AUTO_INCREMENT PRIMARY KEY,
  Product_Name VARCHAR(255) NOT NULL,
  Product_description TEXT,
  Image_Path VARCHAR(255),
  Genre VARCHAR(200) NOT NULL DEFAULT 'Action',
  Price DECIMAL(10,2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS Inventory (
  Product_Id INT PRIMARY KEY,
  Quantity INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_inventory_product FOREIGN KEY (Product_Id) REFERENCES Products(ID) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS Purchase_History (
  Purchase_Id INT AUTO_INCREMENT PRIMARY KEY,
  User_Id INT NOT NULL,
  Item_Name VARCHAR(255) NOT NULL,
  Amount DECIMAL(10,2) NOT NULL,
  Purchase_Date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_purchase_user FOREIGN KEY (User_Id) REFERENCES USERS(User_Id)
);

CREATE TABLE IF NOT EXISTS TestSearchCases (
  case_id INT AUTO_INCREMENT PRIMARY KEY,
  search_term VARCHAR(64) NOT NULL,
  expected_game VARCHAR(127) NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  -- Combined indexed length is 191 utf8mb4 characters (764 bytes).
  UNIQUE KEY uq_search_case (search_term, expected_game)
);

INSERT IGNORE INTO TestSearchCases (search_term, expected_game) VALUES
  ('Shadow', 'Shadow Blade'),
  ('Pixel', 'Pixel Racer');

INSERT INTO Products (Product_Name, Product_description, Image_Path, Genre, Price)
SELECT s.Product_Name, s.Product_description, s.Image_Path, s.Genre, s.Price
FROM (
  SELECT 'Shadow Blade' Product_Name, 'A fast-paced ninja adventure game.' Product_description, '/Game21.jpg' Image_Path, 'Action' Genre, 29.99 Price
  UNION ALL SELECT 'Skyward Quest', 'Explore floating islands and ancient secrets.', '/Game26.jpg', 'Adventure', 24.99
  UNION ALL SELECT 'Pixel Racer', 'Retro-style racing with modern mechanics.', '/Game25.jpeg', 'Racing', 19.99
  UNION ALL SELECT 'Zombie Mayhem', 'Survive waves of undead in post-apocalyptic chaos.', '/Game9.jpg', 'Survival', 14.99
  UNION ALL SELECT 'Space Raiders', 'Defend Earth from alien invaders.', '/Game15.jpeg', 'Sci-fi', 34.99
  UNION ALL SELECT 'Magic Realms', 'Cast spells and conquer fantasy kingdoms.', '/Game14.jpeg', 'RPG', 39.99
  UNION ALL SELECT 'Cyber Pulse', 'High-tech battles in a cyberpunk world.', '/Game12.jpg', 'Action', 27.50
  UNION ALL SELECT 'Battlefront Zero', 'Intense multiplayer warfare on futuristic maps.', '/Game11.jpg', 'Shooter', 31.00
) AS s
WHERE NOT EXISTS (SELECT 1 FROM Products p WHERE p.Product_Name = s.Product_Name);

INSERT INTO Inventory (Product_Id, Quantity)
SELECT p.ID, 100 FROM Products p
LEFT JOIN Inventory i ON i.Product_Id = p.ID
WHERE i.Product_Id IS NULL;
