import requests
from bs4 import BeautifulSoup
import json
import time
import logging
from urllib.parse import urljoin, urlparse
from fake_useragent import UserAgent
import pandas as pd
from datetime import datetime, timedelta
import asyncio
import aiohttp
from typing import List, Dict, Optional

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class BankOfferCrawler:
    def __init__(self):
        self.ua = UserAgent()
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': self.ua.random,
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            'Accept-Encoding': 'gzip, deflate',
            'Connection': 'keep-alive',
        })
        
        # Bank configurations
        self.bank_configs = {
            'hdfc': {
                'name': 'HDFC Bank',
                'base_url': 'https://www.hdfcbank.com',
                'offers_urls': [
                    'https://www.hdfcbank.com/personal/pay/cards/credit-cards/credit-card-offers',
                    'https://www.hdfcbank.com/personal/pay/cards/debit-cards/debit-card-offers'
                ],
                'selectors': {
                    'offer_container': '.offer-card, .promo-card, .card-offer',
                    'title': '.offer-title, .card-title, h3, h4',
                    'description': '.offer-desc, .card-desc, .description, p',
                    'validity': '.validity, .valid-till, .expiry',
                    'terms': '.terms, .conditions, .t-and-c'
                }
            },
            'icici': {
                'name': 'ICICI Bank',
                'base_url': 'https://www.icicibank.com',
                'offers_urls': [
                    'https://www.icicibank.com/personal-banking/cards/credit-card/offers-promotions',
                    'https://www.icicibank.com/personal-banking/cards/debit-card/offers'
                ],
                'selectors': {
                    'offer_container': '.offer-item, .promo-block, .card-container',
                    'title': '.offer-heading, .title, h2, h3',
                    'description': '.offer-content, .desc, .description',
                    'validity': '.validity-date, .valid-period',
                    'terms': '.terms-conditions, .tnc'
                }
            },
            'sbi': {
                'name': 'SBI Bank',
                'base_url': 'https://www.onlinesbi.sbi',
                'offers_urls': [
                    'https://www.onlinesbi.sbi/sbicards/offers',
                    'https://www.onlinesbi.sbi/personal-banking/cards/debit-cards/offers'
                ],
                'selectors': {
                    'offer_container': '.offer-box, .promo-card',
                    'title': '.offer-name, .title, h3',
                    'description': '.offer-details, .description',
                    'validity': '.expiry-date, .validity',
                    'terms': '.terms, .conditions'
                }
            },
            'axis': {
                'name': 'Axis Bank',
                'base_url': 'https://www.axisbank.com',
                'offers_urls': [
                    'https://www.axisbank.com/personal/cards/credit-cards/offers',
                    'https://www.axisbank.com/personal/cards/debit-cards/offers'
                ],
                'selectors': {
                    'offer_container': '.offer-card, .promotion-item',
                    'title': '.offer-title, .promo-title, h3',
                    'description': '.offer-description, .promo-desc',
                    'validity': '.offer-validity, .expires',
                    'terms': '.offer-terms, .terms-and-conditions'
                }
            }
        }

    def check_robots_txt(self, base_url: str) -> bool:
        """Check if crawling is allowed by robots.txt"""
        try:
            robots_url = urljoin(base_url, '/robots.txt')
            response = self.session.get(robots_url, timeout=10)
            if response.status_code == 200:
                # Simple check - in production, use robotparser
                content = response.text.lower()
                if 'disallow: /' in content and 'user-agent: *' in content:
                    logger.warning(f"Robots.txt disallows crawling for {base_url}")
                    return False
            return True
        except Exception as e:
            logger.error(f"Error checking robots.txt for {base_url}: {e}")
            return False

    def extract_offer_data(self, soup: BeautifulSoup, bank_config: Dict, base_url: str) -> List[Dict]:
        """Extract offer data from webpage"""
        offers = []
        selectors = bank_config['selectors']
        
        # Find offer containers
        offer_containers = soup.select(selectors['offer_container'])
        logger.info(f"Found {len(offer_containers)} potential offer containers")
        
        for container in offer_containers:
            try:
                # Extract title
                title_elem = container.select_one(selectors['title'])
                title = title_elem.get_text(strip=True) if title_elem else ""
                
                # Extract description
                desc_elem = container.select_one(selectors['description'])
                description = desc_elem.get_text(strip=True) if desc_elem else ""
                
                # Extract validity
                validity_elem = container.select_one(selectors['validity'])
                validity = validity_elem.get_text(strip=True) if validity_elem else ""
                
                # Extract terms
                terms_elem = container.select_one(selectors['terms'])
                terms = terms_elem.get_text(strip=True) if terms_elem else ""
                
                # Skip if essential data is missing
                if not title or len(title) < 10:
                    continue
                
                # Determine card type and discount
                card_type = self.determine_card_type(title + " " + description)
                discount_info = self.extract_discount_info(title + " " + description)
                
                offer_data = {
                    'title': title[:200],  # Limit length
                    'description': description[:500],
                    'fullDescription': description,
                    'bankName': bank_config['name'],
                    'cardType': card_type,
                    'discountType': discount_info['type'],
                    'discountValue': discount_info['value'],
                    'minOrderValue': discount_info['min_order'],
                    'maxDiscount': discount_info['max_discount'],
                    'validUntil': self.parse_validity(validity),
                    'termsAndConditions': [terms] if terms else [],
                    'isTrending': False,
                    'isFeatured': False,
                    'isLocationBased': 'location' in (title + description).lower(),
                    'crawledAt': datetime.now().isoformat(),
                    'sourceUrl': base_url
                }
                
                offers.append(offer_data)
                
            except Exception as e:
                logger.error(f"Error extracting offer data: {e}")
                continue
        
        return offers

    def determine_card_type(self, text: str) -> str:
        """Determine card type from text"""
        text_lower = text.lower()
        if 'credit card' in text_lower or 'credit' in text_lower:
            return 'Credit Card'
        elif 'debit card' in text_lower or 'debit' in text_lower:
            return 'Debit Card'
        elif 'upi' in text_lower or 'digital' in text_lower:
            return 'UPI'
        else:
            return 'Credit Card'  # Default

    def extract_discount_info(self, text: str) -> Dict:
        """Extract discount information from text"""
        import re
        
        # Look for percentage discounts
        percent_match = re.search(r'(\d+)%\s*(off|discount|cashback)', text.lower())
        if percent_match:
            return {
                'type': 'cashback' if 'cashback' in text.lower() else 'percentage',
                'value': f"{percent_match.group(1)}% OFF",
                'min_order': self.extract_min_order(text),
                'max_discount': self.extract_max_discount(text)
            }
        
        # Look for flat discounts
        flat_match = re.search(r'₹\s*(\d+)\s*(off|discount)', text.lower())
        if flat_match:
            return {
                'type': 'flat',
                'value': f"₹{flat_match.group(1)} OFF",
                'min_order': self.extract_min_order(text),
                'max_discount': int(flat_match.group(1))
            }
        
        # Default
        return {
            'type': 'percentage',
            'value': 'Special Offer',
            'min_order': 0,
            'max_discount': 0
        }

    def extract_min_order(self, text: str) -> int:
        """Extract minimum order value"""
        import re
        match = re.search(r'minimum.*?₹\s*(\d+)', text.lower())
        if match:
            return int(match.group(1))
        return 0

    def extract_max_discount(self, text: str) -> int:
        """Extract maximum discount value"""
        import re
        match = re.search(r'maximum.*?₹\s*(\d+)', text.lower())
        if match:
            return int(match.group(1))
        match = re.search(r'up\s*to.*?₹\s*(\d+)', text.lower())
        if match:
            return int(match.group(1))
        return 0

    def parse_validity(self, validity_text: str) -> str:
        """Parse validity date"""
        if not validity_text:
            # Default to 3 months from now
            future_date = datetime.now() + timedelta(days=90)
            return future_date.strftime("%b %d, %Y")
        
        # Try to extract date patterns
        import re
        date_patterns = [
            r'(\d{1,2})[/-](\d{1,2})[/-](\d{4})',
            r'(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+(\d{4})',
        ]
        
        for pattern in date_patterns:
            match = re.search(pattern, validity_text.lower())
            if match:
                return validity_text
        
        # Default fallback
        return "Dec 31, 2024"

    async def crawl_bank_offers(self, bank_key: str) -> List[Dict]:
        """Crawl offers for a specific bank"""
        bank_config = self.bank_configs.get(bank_key)
        if not bank_config:
            logger.error(f"Unknown bank: {bank_key}")
            return []

        logger.info(f"Starting crawl for {bank_config['name']}")
        
        # Check robots.txt
        if not self.check_robots_txt(bank_config['base_url']):
            logger.warning(f"Skipping {bank_key} due to robots.txt restrictions")
            return []

        all_offers = []
        
        for url in bank_config['offers_urls']:
            try:
                logger.info(f"Crawling URL: {url}")
                
                # Add delay to be respectful
                time.sleep(2)
                
                response = self.session.get(url, timeout=15)
                response.raise_for_status()
                
                soup = BeautifulSoup(response.content, 'html.parser')
                offers = self.extract_offer_data(soup, bank_config, url)
                
                logger.info(f"Extracted {len(offers)} offers from {url}")
                all_offers.extend(offers)
                
            except Exception as e:
                logger.error(f"Error crawling {url}: {e}")
                continue
        
        logger.info(f"Total offers crawled for {bank_key}: {len(all_offers)}")
        return all_offers

    async def crawl_all_banks(self) -> Dict[str, List[Dict]]:
        """Crawl offers from all configured banks"""
        results = {}
        
        for bank_key in self.bank_configs.keys():
            try:
                offers = await self.crawl_bank_offers(bank_key)
                results[bank_key] = offers
                
                # Save individual bank results
                filename = f"offers_{bank_key}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
                with open(filename, 'w', encoding='utf-8') as f:
                    json.dump(offers, f, ensure_ascii=False, indent=2)
                
                logger.info(f"Saved {len(offers)} offers for {bank_key} to {filename}")
                
            except Exception as e:
                logger.error(f"Error crawling {bank_key}: {e}")
                results[bank_key] = []
        
        return results

    def save_to_database(self, offers_data: Dict[str, List[Dict]]):
        """Save crawled offers to database"""
        # This would integrate with your database
        # For now, save to JSON file
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        filename = f"all_bank_offers_{timestamp}.json"
        
        with open(filename, 'w', encoding='utf-8') as f:
            json.dump(offers_data, f, ensure_ascii=False, indent=2)
        
        logger.info(f"Saved all offers to {filename}")

# Main execution
async def main():
    crawler = BankOfferCrawler()
    
    try:
        logger.info("Starting bank offer crawling process...")
        offers_data = await crawler.crawl_all_banks()
        
        # Save results
        crawler.save_to_database(offers_data)
        
        # Print summary
        total_offers = sum(len(offers) for offers in offers_data.values())
        logger.info(f"Crawling completed! Total offers found: {total_offers}")
        
        for bank, offers in offers_data.items():
            logger.info(f"{bank}: {len(offers)} offers")
    
    except Exception as e:
        logger.error(f"Error in main crawling process: {e}")

if __name__ == "__main__":
    asyncio.run(main())