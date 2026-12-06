// controllers/bookController.js
const Joi = require('joi');
const bookModel = require('../models/bookModel.js');

const isbnSchema = Joi.object({
  isbn: Joi.string().length(10).required()
});

const createBookSchema = Joi.object({
  isbn: Joi.string().length(10).required(),
  title: Joi.string().max(200).required(),
  yearPublish: Joi.string().length(4).required(),
  publisherId: Joi.number().integer().required(),
  bookCat: Joi.string().length(2).allow(null).required(),
  authorId: Joi.number().integer().required()
});

async function getAllBooks(req, res) {
  try {
    const title = req.query.title;
    const books = await bookModel.getAllBooks(title);
    res.status(200).json(books);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

async function getBookByIsbn(req, res) {
  const { error, value } = isbnSchema.validate(req.params);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  try {
    const book = await bookModel.getBookByIsbn(value.isbn);
    if (book === null) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json(book);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

async function createBook(req, res) {
  const { error, value } = createBookSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  try {
    const createdBook = await bookModel.createBook(value);
    res.status(201).json(createdBook);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}


module.exports = {
  getAllBooks,
  getBookByIsbn,
  createBook
};