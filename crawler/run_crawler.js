const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs').promises;

class CrawlerManager {
  constructor() {
    this.crawlerPath = path.join(__dirname, 'bank_crawler.py');
    this.outputDir = path.join(__dirname, 'output');
  }

  async ensureOutputDir() {
    try {
      await fs.mkdir(this.outputDir, { recursive: true });
    } catch (error) {
      console.error('Error creating output directory:', error);
    }
  }

  async runCrawler() {
    await this.ensureOutputDir();
    
    return new Promise((resolve, reject) => {
      console.log('🚀 Starting bank offer crawler...');
      
      const pythonProcess = spawn('python3', [this.crawlerPath], {
        cwd: __dirname,
        stdio: ['pipe', 'pipe', 'pipe']
      });

      let output = '';
      let errorOutput = '';

      pythonProcess.stdout.on('data', (data) => {
        const text = data.toString();
        console.log(text);
        output += text;
      });

      pythonProcess.stderr.on('data', (data) => {
        const text = data.toString();
        console.error(text);
        errorOutput += text;
      });

      pythonProcess.on('close', (code) => {
        if (code === 0) {
          console.log('✅ Crawler completed successfully');
          resolve({ output, code });
        } else {
          console.error(`❌ Crawler failed with exit code ${code}`);
          reject(new Error(`Crawler failed: ${errorOutput}`));
        }
      });

      pythonProcess.on('error', (error) => {
        console.error('❌ Failed to start crawler:', error);
        reject(error);
      });
    });
  }

  async getCrawledData() {
    try {
      const files = await fs.readdir(__dirname);
      const jsonFiles = files.filter(file => 
        file.startsWith('all_bank_offers_') && file.endsWith('.json')
      );
      
      if (jsonFiles.length === 0) {
        return null;
      }

      // Get the most recent file
      const latestFile = jsonFiles.sort().reverse()[0];
      const filePath = path.join(__dirname, latestFile);
      
      const data = await fs.readFile(filePath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Error reading crawled data:', error);
      return null;
    }
  }

  async saveToDatabaseFormat(crawledData) {
    // Transform crawled data to database format
    const dbOffers = [];
    
    for (const [bankKey, offers] of Object.entries(crawledData)) {
      for (const offer of offers) {
        // Map to database schema
        const dbOffer = {
          title: offer.title,
          description: offer.description,
          fullDescription: offer.fullDescription,
          bankName: offer.bankName,
          cardType: offer.cardType,
          discountType: offer.discountType,
          discountValue: offer.discountValue,
          minOrderValue: offer.minOrderValue || 0,
          maxDiscount: offer.maxDiscount || 0,
          validUntil: offer.validUntil,
          termsAndConditions: offer.termsAndConditions,
          isTrending: Math.random() > 0.7, // Random trending status
          isFeatured: Math.random() > 0.8, // Random featured status
          isLocationBased: offer.isLocationBased,
          image: this.getDefaultOfferImage(offer.bankName),
          sourceUrl: offer.sourceUrl,
          crawledAt: offer.crawledAt
        };
        
        dbOffers.push(dbOffer);
      }
    }

    // Save formatted data
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `db_formatted_offers_${timestamp}.json`;
    
    await fs.writeFile(
      path.join(__dirname, filename),
      JSON.stringify(dbOffers, null, 2)
    );
    
    console.log(`💾 Saved ${dbOffers.length} formatted offers to ${filename}`);
    return dbOffers;
  }

  getDefaultOfferImage(bankName) {
    const imageMap = {
      'HDFC Bank': 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=150',
      'ICICI Bank': 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=150',
      'SBI Bank': 'https://images.unsplash.com/photo-1611224923853-80b023f02d71?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=150',
      'Axis Bank': 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=150'
    };
    
    return imageMap[bankName] || 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=150';
  }
}

// API endpoint integration
async function crawlAndUpdateOffers() {
  const manager = new CrawlerManager();
  
  try {
    // Run the crawler
    await manager.runCrawler();
    
    // Get crawled data
    const crawledData = await manager.getCrawledData();
    if (!crawledData) {
      throw new Error('No crawled data found');
    }
    
    // Format for database
    const dbOffers = await manager.saveToDatabaseFormat(crawledData);
    
    return {
      success: true,
      totalOffers: dbOffers.length,
      offers: dbOffers,
      summary: Object.entries(crawledData).map(([bank, offers]) => ({
        bank,
        count: offers.length
      }))
    };
    
  } catch (error) {
    console.error('Crawler execution failed:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// Export for use in routes
module.exports = {
  CrawlerManager,
  crawlAndUpdateOffers
};

// CLI execution
if (require.main === module) {
  crawlAndUpdateOffers()
    .then(result => {
      console.log('🎉 Crawling process completed:');
      console.log(JSON.stringify(result, null, 2));
    })
    .catch(error => {
      console.error('❌ Crawling failed:', error);
      process.exit(1);
    });
}