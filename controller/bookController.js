import Book from "../models/book.model.js";

const bookController = {
  addBook: async (req, res) => {
    const { url, title, author } = req.body;

    if (!url || !title || !author) {
      return res.status(400).send({
        msg: "All fields are required",
      });
    }
    console.log(req.user);
    const { id } = req.user;
    try {
      const checkIsAval = await Book.findOne({ title: title });
      if (checkIsAval) {
        return res.status(200).send({ msg: "Books   already exists" });
      }
      const newBook = new Book({
        url,
        user: id,
        title,
        author,
      });
      await newBook.save();
      res.send({ msg: "Book added successfully" });
    } catch (error) {
      res.status(403).send({ err: error.message });
    }
  },
  getBookById: async (req, res) => {
    const { bookId } = req.params;
    const { id: userId } = req.user;
    try {
      const singleBook = await Book.findOne({ _id: bookId, user: userId });
      if (!singleBook) {
        return res.status(404).send({ msg: "Book not found or you don't have access" });
      }
      res.status(200).json(singleBook);
    } catch (error) {
      res.status(400).send({ err: error.message });
    }
  },
  getAllBooks: async (req, res) => {
    const { id: userId } = req.user;
    try {
      const allBooks = await Book.find({ user: userId });
      if (allBooks.length === 0) {
        return res.status(200).send({ msg: "No books found for this user", books: [] });
      }
      return res.status(200).json(allBooks);
    } catch (error) {
      res.status(400).send({ err: error.message });
    }
  },
  updateBook: async (req, res) => {
    try {
      const { bookId } = req.params;
      const { id: userId } = req.user;

      const book = await Book.findOne({
        _id: bookId,
        user: userId
      });

      if (!book) {
        return res.status(404).send({ msg: "Book not found or unauthorized" });
      }

      const updatedBook = await Book.findByIdAndUpdate(bookId, {
        $set: req.body
      }, { new: true });

      res.status(200).send({ msg: "Data updated successfully", book: updatedBook });

    } catch (error) {
      res.status(400).send({ Error: error.message });
    }
  },

  deleteBook: async (req, res) => {
    const { id: userId } = req.user;
    try {
      let { bookId } = req.params;
      let book = await Book.findOne({ _id: bookId, user: userId });
      if (!book) {
        return res.status(404).send({ msg: "Book not found or unauthorized" });
      }

      await Book.findByIdAndDelete(bookId);
      res.status(200).send({ msg: "Book deleted successfully" });
    } catch (error) {
      res.status(500).send({ err: error.message });
    }
  },
};

export default bookController;
