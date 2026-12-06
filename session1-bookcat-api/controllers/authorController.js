// controllers/authorController.js
const Joi = require('joi');
const authorModel = require('../models/authorModel');

const idSchema = Joi.object({
  id: Joi.number().integer().min(1).required()
});

const createAuthorSchema = Joi.object({
  id: Joi.number().integer().min(1).required(),
  name: Joi.string().max(100).required()
});

const updateAuthorSchema = Joi.object({
  name: Joi.string().max(100).required()
});

async function getAllAuthors(req, res) {
  try {
    const authors = await authorModel.getAllAuthors();
    res.status(200).json(authors);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

async function getAuthorById(req, res) {
  const { error, value } = idSchema.validate(req.params);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  try {
    const author = await authorModel.getAuthorById(value.id);
    if (author === null) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json(author);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

async function createAuthor(req, res) {
  const { error, value } = createAuthorSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  try {
    const createdAuthor = await authorModel.createAuthor(value);
    res.status(201).json(createdAuthor);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

async function updateAuthor(req, res) {
  const { error: paramError, value: paramValue } = idSchema.validate(req.params);
  if (paramError) {
    return res.status(400).json({ error: paramError.details[0].message });
  }

  const { error: bodyError, value: bodyValue } = updateAuthorSchema.validate(req.body);
  if (bodyError) {
    return res.status(400).json({ error: bodyError.details[0].message });
  }

  try {
    const updatedAuthor = await authorModel.updateAuthor(paramValue.id, bodyValue.name);
    if (updatedAuthor === null) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json(updatedAuthor);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

async function deleteAuthor(req, res) {
  const { error, value } = idSchema.validate(req.params);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  try {
    const deleted = await authorModel.deleteAuthor(value.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

module.exports = {
  getAllAuthors,
  getAuthorById,
  createAuthor,
  updateAuthor,
  deleteAuthor
};