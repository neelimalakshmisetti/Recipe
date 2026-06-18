const express = require('express')
const bcrypt = require('bcryptjs')
const passport = require('passport')
const User = require('../models/User')

const router = express.Router()

// Register user
router.post('/register', async function(req, res) {
    try {
        const { username, password } = req.body
        if (!username || !password) {
            return res.status(400).json({ message: 'Please enter username and password' })
        }

        const existingUser = await User.findOne({ username: username })
        if (existingUser) {
            return res.status(400).json({ message: 'Username already taken' })
        }

        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, salt)

        const newUser = new User({
            username: username,
            password: hashedPassword
        })

        await newUser.save()
        return res.status(201).json({ message: 'User registered successfully' })
    } catch (error) {
        return res.status(500).json({ message: 'Server error', error: error.message })
    }
})

// Login user
router.post('/login', function(req, res, next) {
    passport.authenticate('local', function(err, user, info) {
        if (err) {
            return res.status(500).json({ message: 'Server error', error: err.message })
        }
        if (!user) {
            return res.status(400).json({ message: info.message })
        }
        req.logIn(user, function(err) {
            if (err) {
                return res.status(500).json({ message: 'Login failed', error: err.message })
            }
            return res.status(200).json({ message: 'Login successful' })
        })
    })(req, res, next)
})

// Logout user
router.get('/logout', function(req, res) {
    req.logout(function(err) {
        if (err) {
            return res.status(500).json({ message: 'Logout failed', error: err.message })
        }
        return res.status(200).json({ message: 'Logout successful' })
    })
})

module.exports = router
