module.exports = {
    ensureAuth: function(req, res, next) {
        if (req.isAuthenticated()) {
            return next()
        }
        return res.status(401).json({ message: 'You must login first' })
    }
}
