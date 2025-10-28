// database/jobModel.js
const mongoose = require('mongoose');

const JobSchema = new mongoose.Schema({
    // Use the external API's unique ID for tracking updates/deletes
    externalId: {
        type: String,
        required: true,
        unique: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    company: { // We'll just hardcode a company name for the mock data
        type: String,
        default: "Fictional Tech Inc."
    },
    description: {
        type: String,
        required: true
    },
    // Timestamp when the job was last updated in OUR database
    cachedAt: {
        type: Date,
        default: Date.now
    }
});

const Job = mongoose.model('Job', JobSchema);

module.exports = Job;