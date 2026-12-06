// controllers/bookCopyController.js
const Joi = require('joi');
const bookCopyModel = require('../models/bookCopyModel');
const bookModel = require('../models/bookModel');

const addCopySchema = Joi.object({
  isbn: Joi.string().length(10).required(),
  copyNo: Joi.number().integer().min(1).max(255).required(),   // tinyint: 0 to 255
  rentalRate: Joi.number().min(2.5).required(),                 // CHECK (RentalRate >= 2.50)
});

async function createCopy(req, res) {
  const body = req.body || {};
  const { error, value } = addCopySchema.validate({
    isbn: req.params.isbn,
    copyNo: body.copyNo,
    rentalRate: body.rentalRate,
  });
  if (error) return res.status(400).json({ error: error.details[0].message });

  try {
    const book = await bookModel.getBookByIsbn(value.isbn);
    if (book === null) return res.status(404).json({ error: 'Not found' });

    const existing = await bookCopyModel.getCopy(value.isbn, value.copyNo);
    if (existing !== null) return res.status(409).json({ error: 'Copy already exists' });

    const copy = await bookCopyModel.addCopy(value.isbn, value.copyNo, value.rentalRate);
    res.status(201).json(copy);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

async function getCopy(req, res) {
  const { error, value } = copySchema.validate(req.params);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  try {
    const copy = await bookCopyModel.getCopy(value.isbn, value.copyNo);
    if (copy === null) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json(copy);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

async function updateRate(req, res) {
  const { error, value } = copySchema.validate(req.params);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const rentalRate = Number(req.body.rentalRate);
  if (req.body.rentalRate === undefined || Number.isNaN(rentalRate) || rentalRate < 0) {
    return res.status(400).json({ error: 'Invalid rentalRate' });
  }

  try {
    const updated = await bookCopyModel.updateRate(value.isbn, value.copyNo, rentalRate);
    if (!updated) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json({
      ISBN: value.isbn,
      copyNo: value.copyNo,
      RentalRate: rentalRate
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

async function deleteCopy(req, res) {
  const { error, value } = copySchema.validate(req.params);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  try {
    const deleted = await bookCopyModel.deleteCopy(value.isbn, value.copyNo);
    if (!deleted) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

async function rentCopy(req, res) {
  const { error, value } = copySchema.validate(req.params);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const isbn = value.isbn;
  const copyNo = value.copyNo;

  try {
    const available = await bookCopyModel.checkAvailable(isbn, copyNo);
    if (available === null) {
      return res.status(404).json({ error: 'Not found' });
    }
    if (available === false) {
      return res.status(409).json({ error: 'Copy is already rented' });
    }

    await bookCopyModel.markRented(isbn, copyNo);
    res.status(200).json({ ISBN: isbn, copyNo, Status: 'M' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

async function returnCopy(req, res) {
  const { error, value } = copySchema.validate(req.params);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const isbn = value.isbn;
  const copyNo = value.copyNo;

  try {
    const available = await bookCopyModel.checkAvailable(isbn, copyNo);
    if (available === null) {
      return res.status(404).json({ error: 'Not found' });
    }
    if (available === true) {
      return res.status(409).json({ error: 'Copy is not rented' });
    }

    await bookCopyModel.markReturned(isbn, copyNo);
    res.status(200).json({ ISBN: isbn, copyNo, Status: 'D' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

module.exports = {
  getCopy,
  updateRate,
  deleteCopy,
  rentCopy,
  returnCopy,
  createCopy
};

