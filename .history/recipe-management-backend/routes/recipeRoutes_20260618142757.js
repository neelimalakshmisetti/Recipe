const express = require('express')
const multer = require('multer')
const cloudinary = require('../config/cloudinary')
const Recipe = require('../models/Recipe')
const { ensureAuth } = require('../middleware/auth')

const router = express.Router()
const upload = multer({ storage: multer.memoryStorage() })

// Add recipe
router.post('/add', ensureAuth, upload.single('image'), async function(req, res) {
    try {
        const { title, ingredients, instructions } = req.body
        if (!title || !ingredients || !instructions || !req.file) {
            return res.status(400).json({ message: 'Please fill all fields and upload image' })
        }

        const uploadResult = await cloudinary.uploader.upload_stream({ resource_type: 'image' }, function(error, result) {
            if (error) {
                return res.status(500).json({ message: 'Image upload failed', error: error.message })
            }
            saveRecipe(result.secure_url)
        })

        function saveRecipe(imageUrl) {
            const newRecipe = new Recipe({
                title: title,
                ingredients: ingredients,
                instructions: instructions,
                image: imageUrl,
                createdBy: req.user._id
            })

            newRecipe.save()
                .then(function(recipe) {
                    return res.status(201).json({ message: 'Recipe added', recipe: recipe })
                })
                .catch(function(error) {
                    return res.status(500).json({ message: 'Recipe save failed', error: error.message })
                })
        }

        uploadResult.end(req.file.buffer)
    } catch (error) {
        return res.status(500).json({ message: 'Server error', error: error.message })
    }
})

// Get all recipes
router.get('/', async function(req, res) {
    try {
        const recipes = await Recipe.find().populate('createdBy', 'username').sort({ createdAt: -1 })
        return res.status(200).json({ recipes: recipes })
    } catch (error) {
        return res.status(500).json({ message: 'Server error', error: error.message })
    }
})

// Get recipe by id
router.get('/:id', async function(req, res) {
    try {
        const recipe = await Recipe.findById(req.params.id).populate('createdBy', 'username')
        if (!recipe) {
            return res.status(404).json({ message: 'Recipe not found' })
        }
        return res.status(200).json({ recipe: recipe })
    } catch (error) {
        return res.status(500).json({ message: 'Server error', error: error.message })
    }
})

// Update recipe
router.put('/:id', ensureAuth, upload.single('image'), async function(req, res) {
    try {
        const recipe = await Recipe.findById(req.params.id)
        if (!recipe) {
            return res.status(404).json({ message: 'Recipe not found' })
        }

        if (recipe.createdBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'You are not allowed to edit this recipe' })
        }

        const { title, ingredients, instructions } = req.body
        if (title) recipe.title = title
        if (ingredients) recipe.ingredients = ingredients
        if (instructions) recipe.instructions = instructions

        if (req.file) {
            const uploadResult = await cloudinary.uploader.upload_stream({ resource_type: 'image' }, function(error, result) {
                if (error) {
                    return res.status(500).json({ message: 'Image upload failed', error: error.message })
                }
                recipe.image = result.secure_url
                recipe.save()
                    .then(function(updatedRecipe) {
                        return res.status(200).json({ message: 'Recipe updated', recipe: updatedRecipe })
                    })
                    .catch(function(error) {
                        return res.status(500).json({ message: 'Recipe save failed', error: error.message })
                    })
            })
            uploadResult.end(req.file.buffer)
            return
        }

        await recipe.save()
        return res.status(200).json({ message: 'Recipe updated', recipe: recipe })
    } catch (error) {
        return res.status(500).json({ message: 'Server error', error: error.message })
    }
})

// Delete recipe
router.delete('/:id', ensureAuth, async function(req, res) {
    try {
        const recipe = await Recipe.findById(req.params.id)
        if (!recipe) {
            return res.status(404).json({ message: 'Recipe not found' })
        }

        if (recipe.createdBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'You are not allowed to delete this recipe' })
        }

        await Recipe.findByIdAndDelete(req.params.id)
        return res.status(200).json({ message: 'Recipe deleted' })
    } catch (error) {
        return res.status(500).json({ message: 'Server error', error: error.message })
    }
})

module.exports = router
