const cron = require('node-cron');
const fetch = require('node-fetch'); 
const Job = require('./jobModel'); 

const EXTERNAL_JOB_API = process.env.EXTERNAL_JOB_API;
const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY; 
const RAPIDAPI_HOST = process.env.RAPIDAPI_HOST; 

/**
 * Fetches data from the external API and updates the local cache.
 */
async function updateJobCache() {
    console.log('--- Starting JSearch API Update ---');
    
    // We will fetch more results by querying a few different terms on separate pages
    const queries = [
        { query: "Node.js Developer", pages: 1 },
        { query: "React Developer", pages: 1 },
        { query: "Full Stack", pages: 1 } // Add more queries to increase total cached jobs
    ];
    
    let totalUpsertCount = 0;
    
    for (const { query, pages } of queries) {
        for (let page = 1; page <= pages; page++) {
            // Updated to fetch more pages/results
            const searchURL = `${EXTERNAL_JOB_API}?query=${encodeURIComponent(query)}&page=${page}&num_pages=1`; 
            
            try {
                const response = await fetch(searchURL, {
                    method: 'GET',
                    headers: {
                        'X-RapidAPI-Key': RAPIDAPI_KEY,
                        'X-RapidAPI-Host': RAPIDAPI_HOST
                    }
                });

                if (!response.ok) {
                    const errorText = await response.text();
                    console.error(`API Error for query '${query}': Status ${response.status}. Response: ${errorText}`);
                    continue; // Skip this query and try the next one
                }
                
                const data = await response.json();
                const externalJobs = data.data || []; 

                for (const job of externalJobs) {
                    const jobData = {
                        externalId: String(job.job_id), 
                        title: job.job_title,
                        company: job.employer_name || "Confidential Company",
                        description: job.job_description || 'No description provided.', 
                    };

                    await Job.findOneAndUpdate(
                        { externalId: jobData.externalId },
                        { ...jobData, cachedAt: Date.now() },
                        { upsert: true, new: true, setDefaultsOnInsert: true }
                    );
                    totalUpsertCount++;
                }
            } catch (error) {
                console.error(`Error processing API call for query '${query}':`, error.message);
            }
        }
    }

    console.log(`Successfully updated cache. Total jobs processed: ${totalUpsertCount}`);
    console.log('--- JSearch API Update Finished ---');
}

// The rest of the scheduling code remains the same
function startJobScheduler() {
    updateJobCache(); 
    cron.schedule('0 * * * *', updateJobCache); 
    console.log('Job scheduler started. Running hourly.');
}

module.exports = { startJobScheduler, updateJobCache };
