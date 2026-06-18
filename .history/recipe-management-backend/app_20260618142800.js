const express = require('express')
const mongoose = require('mongoose')
const session = require('express-session')
const MongoStore = require('connect-mongo')
const passport = require('passport')
const dotenv = require('dotenv')
const authRoutes = require('./routes/authRoutes')
const recipeRoutes = require('./routes/recipeRoutes')

dotenv.config()
require('./config/passport')(passport)

const app = express()
const PORT = process.env.PORT || 5000

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
    .then(function() {
        console.log('MongoDB connected')
    })
    .catch(function(error) {
        console.error('MongoDB connection error', error)
    })

// Middlewares
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use(
    session({
        secret: process.env.SESSION_SECRET || 'secret123',
        resave: false,
        saveUninitialized: false,
        store: MongoStore.create({ mongoUrl: process.env.MONGO_URI })
    })
)

app.use(passport.initialize())
app.use(passport.session())

// Routes
app.use('/auth', authRoutes)
app.use('/recipes', recipeRoutes)

app.get('/', function(req, res) {
    res.send('Recipe Management Backend is running')
})

app.listen(PORT, function() {
    console.log('Server is running on port ' + PORT)
})
