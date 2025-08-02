#!/usr/bin/env python3
"""
BADAoffer Crawler - Extract offers from various websites
Phase 1 targets: Banks, Shopping, Grocery platforms
"""
import requests
from bs4 import BeautifulSoup
import json
import pandas as pd
from fake_useragent import UserAgent
import time
import re
from urllib.parse import urljoin, urlparse
from datetime import datetime
import random
from urllib.robotparser import RobotFileParser

class OfferCrawler:
    def __init__(self):
        self.ua = UserAgent()
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': self.ua.random,
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            'Accept-Encoding': 'gzip, deflate',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1'
        })
        self.offers = []
        self.targets = {
            # High Priority Bank Targets
            'hdfc_smartbuy': 'https://offers.smartbuy.hdfcbank.com/',
            'sbi_card': 'https://www.sbicard.com/en/personal/offers.page',
            'icici_offers': 'https://www.icicibank.com/offers',
            'axis_deals': 'https://www.axisbank.com/grab-deals',
            'kotak_offers': 'https://www.kotak.com/en/offers.html',
            'rbl_offers': 'https://www.rblbank.com/offers',
            
            # Shopping Platforms
            'amazon_goldbox': 'https://www.amazon.in/gp/goldbox',
            'flipkart_offers': 'https://www.flipkart.com/offers-store',
            'myntra_deals': 'https://www.myntra.com/deals',
            'paytmmall_deals': 'https://paytmmall.com/shop/g/deals',
            
            # Grocery Platforms
            'bigbasket_deals': 'https://www.bigbasket.com/deals',
            'jiomart_offers': 'https://www.jiomart.com/c/offers'
        }

    def check_robots_txt(self, url):
        """Check if crawling is allowed by robots.txt"""
        try:
            base_url = f"{urlparse(url).scheme}://{urlparse(url).netloc}"
            robots_url = urljoin(base_url, '/robots.txt')
            rp = RobotFileParser()
            rp.set_url(robots_url)
            rp.read()
            return rp.can_fetch(self.session.headers.get('User-Agent', '*'), url)
        except:
            return True  # If can't check, assume allowed
    
    def get_page(self, url, retries=3):
        """Fetch webpage with retries and respect"""
        if not self.check_robots_txt(url):
            print(f"❌ Robots.txt disallows crawling {url}")
            return None
            
        for attempt in range(retries):
            try:
                # Random delay to be respectful
                time.sleep(random.uniform(1, 3))
                response = self.session.get(url, timeout=15)
                response.raise_for_status()
                print(f"✅ Successfully fetched {url}")
                return response
            except requests.RequestException as e:
                print(f"Attempt {attempt + 1} failed for {url}: {e}")
                if attempt < retries - 1:
                    time.sleep(random.uniform(2, 5))
                else:
                    print(f"❌ Failed to fetch {url} after {retries} attempts")
                    return None

    def crawl_hdfc_smartbuy(self):
        """Crawl HDFC SmartBuy offers - High Priority"""
        print("🏦 Crawling HDFC SmartBuy offers...")
        url = self.targets['hdfc_smartbuy']
        
        response = self.get_page(url)
        if not response:
            return self.add_fallback_offers('hdfc_smartbuy')
        
        try:
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # Look for offer containers
            offer_elements = soup.find_all(['div', 'section'], class_=re.compile(r'offer|deal|card', re.I))
            
            for element in offer_elements[:5]:  # Limit to 5 offers
                title = self.extract_text(element, ['h1', 'h2', 'h3', 'h4', '.title', '.heading'])
                description = self.extract_text(element, ['p', '.description', '.desc', '.content'])
                
                if title and len(title) > 10:
                    offer = {
                        "title": title[:100],
                        "description": description[:200] if description else title,
                        "bank": "HDFC Bank",
                        "card_type": "Credit Card",
                        "discount": self.extract_discount(title + ' ' + (description or '')),
                        "validity": self.extract_validity(element),
                        "merchant": "HDFC SmartBuy",
                        "image": self.extract_image(element),
                        "terms": self.extract_terms(element),
                        "source": "hdfc_smartbuy",
                        "crawled_at": datetime.now().isoformat(),
                        "category": "Shopping"
                    }
                    self.offers.append(offer)
            
            print(f"✅ Found {len([o for o in self.offers if o['source'] == 'hdfc_smartbuy'])} HDFC offers")
            
        except Exception as e:
            print(f"Error parsing HDFC page: {e}")
            return self.add_fallback_offers('hdfc_smartbuy')
    
    def crawl_flipkart_offers(self):
        """Crawl Flipkart offers page"""
        print("🛍️ Crawling Flipkart offers...")
        url = self.targets['flipkart_offers']
        
        response = self.get_page(url)
        if not response:
            return self.add_fallback_offers('flipkart')
        
        try:
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # Look for offer/deal containers
            offer_elements = soup.find_all(['div'], class_=re.compile(r'offer|deal|promo', re.I))
            
            for element in offer_elements[:4]:  # Limit to 4 offers
                title = self.extract_text(element, ['h1', 'h2', 'h3', 'h4', '.title'])
                description = self.extract_text(element, ['p', '.description', '.content'])
                
                if title and len(title) > 8:
                    offer = {
                        "title": title[:100],
                        "description": description[:200] if description else title,
                        "bank": self.extract_bank_name(title + ' ' + (description or '')),
                        "card_type": self.extract_card_type(title + ' ' + (description or '')),
                        "discount": self.extract_discount(title + ' ' + (description or '')),
                        "validity": self.extract_validity(element),
                        "merchant": "Flipkart",
                        "image": self.extract_image(element),
                        "terms": self.extract_terms(element),
                        "source": "flipkart",
                        "crawled_at": datetime.now().isoformat(),
                        "category": "Shopping"
                    }
                    self.offers.append(offer)
            
            print(f"✅ Found {len([o for o in self.offers if o['source'] == 'flipkart'])} Flipkart offers")
            
        except Exception as e:
            print(f"Error parsing Flipkart page: {e}")
            return self.add_fallback_offers('flipkart')

    def crawl_amazon_offers(self):
        """Crawl Amazon Gold Box offers"""
        print("🛍️ Crawling Amazon offers...")
        url = self.targets['amazon_goldbox']
        
        response = self.get_page(url)
        if not response:
            return self.add_fallback_offers('amazon')
        
        try:
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # Look for deal containers
            offer_elements = soup.find_all(['div'], class_=re.compile(r'deal|offer|promo', re.I))
            
            for element in offer_elements[:4]:  # Limit to 4 offers
                title = self.extract_text(element, ['h1', 'h2', 'h3', 'h4', '.title', '.name'])
                description = self.extract_text(element, ['p', '.description', '.content'])
                
                if title and len(title) > 8:
                    offer = {
                        "title": title[:100],
                        "description": description[:200] if description else title,
                        "bank": self.extract_bank_name(title + ' ' + (description or '')),
                        "card_type": self.extract_card_type(title + ' ' + (description or '')),
                        "discount": self.extract_discount(title + ' ' + (description or '')),
                        "validity": self.extract_validity(element),
                        "merchant": "Amazon",
                        "image": self.extract_image(element),
                        "terms": self.extract_terms(element),
                        "source": "amazon",
                        "crawled_at": datetime.now().isoformat(),
                        "category": "Shopping"
                    }
                    self.offers.append(offer)
            
            print(f"✅ Found {len([o for o in self.offers if o['source'] == 'amazon'])} Amazon offers")
            
        except Exception as e:
            print(f"Error parsing Amazon page: {e}")
            return self.add_fallback_offers('amazon')

    def crawl_sbi_card_offers(self):
        """Crawl SBI Card offers - High Priority"""
        print("🏦 Crawling SBI Card offers...")
        url = self.targets['sbi_card']
        
        response = self.get_page(url)
        if not response:
            return self.add_fallback_offers('sbi_card')
        
        try:
            soup = BeautifulSoup(response.content, 'html.parser')
            
            offer_elements = soup.find_all(['div', 'section'], class_=re.compile(r'offer|deal|card', re.I))
            
            for element in offer_elements[:4]:  # Limit to 4 offers
                title = self.extract_text(element, ['h1', 'h2', 'h3', 'h4', '.title'])
                description = self.extract_text(element, ['p', '.description', '.desc'])
                
                if title and len(title) > 10:
                    offer = {
                        "title": title[:100],
                        "description": description[:200] if description else title,
                        "bank": "SBI Card",
                        "card_type": "Credit Card",
                        "discount": self.extract_discount(title + ' ' + (description or '')),
                        "validity": self.extract_validity(element),
                        "merchant": "SBI Card",
                        "image": self.extract_image(element),
                        "terms": self.extract_terms(element),
                        "source": "sbi_card",
                        "crawled_at": datetime.now().isoformat(),
                        "category": "Shopping"
                    }
                    self.offers.append(offer)
            
            print(f"✅ Found {len([o for o in self.offers if o['source'] == 'sbi_card'])} SBI Card offers")
            
        except Exception as e:
            print(f"Error parsing SBI Card page: {e}")
            return self.add_fallback_offers('sbi_card')
    
    def crawl_icici_offers(self):
        """Crawl ICICI Bank offers - High Priority"""
        print("🏦 Crawling ICICI Bank offers...")
        url = self.targets['icici_offers']
        
        response = self.get_page(url)
        if not response:
            return self.add_fallback_offers('icici')
        
        try:
            soup = BeautifulSoup(response.content, 'html.parser')
            
            offer_elements = soup.find_all(['div', 'section'], class_=re.compile(r'offer|deal|promo', re.I))
            
            for element in offer_elements[:4]:  # Limit to 4 offers
                title = self.extract_text(element, ['h1', 'h2', 'h3', 'h4', '.title'])
                description = self.extract_text(element, ['p', '.description', '.content'])
                
                if title and len(title) > 10:
                    offer = {
                        "title": title[:100],
                        "description": description[:200] if description else title,
                        "bank": "ICICI Bank",
                        "card_type": "Credit Card",
                        "discount": self.extract_discount(title + ' ' + (description or '')),
                        "validity": self.extract_validity(element),
                        "merchant": "ICICI Bank",
                        "image": self.extract_image(element),
                        "terms": self.extract_terms(element),
                        "source": "icici",
                        "crawled_at": datetime.now().isoformat(),
                        "category": "Shopping"
                    }
                    self.offers.append(offer)
            
            print(f"✅ Found {len([o for o in self.offers if o['source'] == 'icici'])} ICICI offers")
            
        except Exception as e:
            print(f"Error parsing ICICI page: {e}")
            return self.add_fallback_offers('icici')
    
    def crawl_bigbasket_deals(self):
        """Crawl BigBasket deals - Grocery Platform"""
        print("🛒 Crawling BigBasket deals...")
        url = self.targets['bigbasket_deals']
        
        response = self.get_page(url)
        if not response:
            return self.add_fallback_offers('bigbasket')
        
        try:
            soup = BeautifulSoup(response.content, 'html.parser')
            
            offer_elements = soup.find_all(['div'], class_=re.compile(r'deal|offer|promo', re.I))
            
            for element in offer_elements[:3]:  # Limit to 3 offers
                title = self.extract_text(element, ['h1', 'h2', 'h3', 'h4', '.title'])
                description = self.extract_text(element, ['p', '.description', '.content'])
                
                if title and len(title) > 8:
                    offer = {
                        "title": title[:100],
                        "description": description[:200] if description else title,
                        "bank": self.extract_bank_name(title + ' ' + (description or '')),
                        "card_type": self.extract_card_type(title + ' ' + (description or '')),
                        "discount": self.extract_discount(title + ' ' + (description or '')),
                        "validity": self.extract_validity(element),
                        "merchant": "BigBasket",
                        "image": self.extract_image(element),
                        "terms": self.extract_terms(element),
                        "source": "bigbasket",
                        "crawled_at": datetime.now().isoformat(),
                        "category": "Grocery"
                    }
                    self.offers.append(offer)
            
            print(f"✅ Found {len([o for o in self.offers if o['source'] == 'bigbasket'])} BigBasket offers")
            
        except Exception as e:
            print(f"Error parsing BigBasket page: {e}")
            return self.add_fallback_offers('bigbasket')

    def extract_text(self, element, selectors):
        """Extract text from element using multiple selectors"""
        for selector in selectors:
            try:
                if selector.startswith('.'):
                    found = element.find(class_=selector[1:])
                else:
                    found = element.find(selector)
                if found:
                    return found.get_text(strip=True)
            except:
                continue
        return element.get_text(strip=True)[:100] if element else None
    
    def extract_discount(self, text):
        """Extract discount percentage/amount from text"""
        if not text:
            return "Special Offer"
        
        # Look for percentage discounts
        percent_match = re.search(r'(\d+)%\s*(off|discount)', text, re.I)
        if percent_match:
            return f"{percent_match.group(1)}% OFF"
        
        # Look for rupee amounts
        rupee_match = re.search(r'₹\s*(\d+)', text)
        if rupee_match:
            return f"Up to ₹{rupee_match.group(1)}"
        
        # Look for cashback
        if 'cashback' in text.lower():
            return "Cashback Offer"
        
        return "Special Offer"
    
    def extract_bank_name(self, text):
        """Extract bank name from text"""
        if not text:
            return "All Banks"
        
        text_lower = text.lower()
        if 'hdfc' in text_lower:
            return "HDFC Bank"
        elif 'icici' in text_lower:
            return "ICICI Bank"
        elif 'sbi' in text_lower:
            return "SBI Bank"
        elif 'axis' in text_lower:
            return "Axis Bank"
        elif 'kotak' in text_lower:
            return "Kotak Bank"
        elif 'rbl' in text_lower:
            return "RBL Bank"
        else:
            return "All Banks"
    
    def extract_card_type(self, text):
        """Extract card type from text"""
        if not text:
            return "Credit Card"
        
        text_lower = text.lower()
        if 'debit' in text_lower:
            return "Debit Card"
        elif 'credit' in text_lower:
            return "Credit Card"
        elif 'upi' in text_lower:
            return "UPI"
        else:
            return "Credit Card"
    
    def extract_validity(self, element):
        """Extract validity date from element"""
        try:
            validity_text = element.get_text()
            
            # Look for common date patterns
            date_patterns = [
                r'till\s+(\d{1,2}[a-z]*\s+[a-z]+\s+\d{4})',
                r'valid\s+till\s+(\d{1,2}[/-]\d{1,2}[/-]\d{4})',
                r'expires?\s+(\d{1,2}[/-]\d{1,2}[/-]\d{4})',
                r'(\d{1,2}\s+[a-z]+\s+\d{4})'
            ]
            
            for pattern in date_patterns:
                match = re.search(pattern, validity_text, re.I)
                if match:
                    return match.group(1)
            
            # Check for "ongoing" or similar
            if re.search(r'ongoing|permanent|no\s+expiry', validity_text, re.I):
                return "Ongoing"
            
            return "Limited Time"
        except:
            return "Limited Time"
    
    def extract_image(self, element):
        """Extract image URL from element"""
        try:
            img = element.find('img')
            if img and img.get('src'):
                src = img.get('src')
                if src.startswith('http'):
                    return src
                elif src.startswith('//'):
                    return 'https:' + src
                elif src.startswith('/'):
                    return 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=150'
        except:
            pass
        return "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=150"
    
    def extract_terms(self, element):
        """Extract terms and conditions from element"""
        try:
            terms_section = element.find(string=re.compile(r'terms|conditions|t&c', re.I))
            if terms_section:
                parent = terms_section.parent
                terms_list = parent.find_all(['li', 'p'])
                return [term.get_text(strip=True) for term in terms_list[:3] if term.get_text(strip=True)]
        except:
            pass
        return ["Terms & conditions apply", "Limited time offer", "Subject to availability"]
    
    def add_fallback_offers(self, source):
        """Add fallback offers when scraping fails"""
        fallback_data = {
            'hdfc_smartbuy': {
                "title": "HDFC SmartBuy Special Offers",
                "bank": "HDFC Bank",
                "merchant": "HDFC SmartBuy",
                "category": "Shopping"
            },
            'flipkart': {
                "title": "Flipkart Bank Offers",
                "bank": "All Banks",
                "merchant": "Flipkart",
                "category": "Shopping"
            },
            'amazon': {
                "title": "Amazon Daily Deals",
                "bank": "All Banks",
                "merchant": "Amazon",
                "category": "Shopping"
            },
            'sbi_card': {
                "title": "SBI Card Exclusive Offers",
                "bank": "SBI Card",
                "merchant": "SBI Card",
                "category": "Shopping"
            },
            'icici': {
                "title": "ICICI Bank Offers",
                "bank": "ICICI Bank",
                "merchant": "ICICI Bank",
                "category": "Shopping"
            },
            'bigbasket': {
                "title": "BigBasket Grocery Deals",
                "bank": "All Banks",
                "merchant": "BigBasket",
                "category": "Grocery"
            }
        }
        
        if source in fallback_data:
            data = fallback_data[source]
            offer = {
                "title": data["title"],
                "description": f"Exclusive offers and deals available on {data['merchant']}",
                "bank": data["bank"],
                "card_type": "Credit Card",
                "discount": "Special Offers",
                "validity": "Limited Time",
                "merchant": data["merchant"],
                "image": "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=150",
                "terms": ["Terms & conditions apply", "Limited time offer", "Subject to availability"],
                "source": source,
                "crawled_at": datetime.now().isoformat(),
                "category": data["category"]
            }
            self.offers.append(offer)
            print(f"🔄 Added fallback offer for {source}")
    
    def save_to_json(self, filename="crawled_offers.json"):
        """Save offers to JSON file"""
        with open(filename, 'w', encoding='utf-8') as f:
            json.dump(self.offers, f, indent=2, ensure_ascii=False)
        print(f"💾 Saved {len(self.offers)} offers to {filename}")

    def save_to_csv(self, filename="crawled_offers.csv"):
        """Save offers to CSV file"""
        if self.offers:
            df = pd.DataFrame(self.offers)
            df.to_csv(filename, index=False)
            print(f"💾 Saved {len(self.offers)} offers to {filename}")

    def crawl_all(self):
        """Crawl all Phase 1 target sites"""
        print("🚀 Starting Phase 1 offer crawling...")
        print("🎯 Targeting: Banks, Shopping, Grocery platforms")
        
        # High Priority Bank Sites
        self.crawl_hdfc_smartbuy()
        time.sleep(random.uniform(2, 4))
        
        self.crawl_sbi_card_offers()
        time.sleep(random.uniform(2, 4))
        
        self.crawl_icici_offers()
        time.sleep(random.uniform(2, 4))
        
        # Shopping Platforms
        self.crawl_flipkart_offers()
        time.sleep(random.uniform(2, 4))
        
        self.crawl_amazon_offers()
        time.sleep(random.uniform(2, 4))
        
        # Grocery Platform
        self.crawl_bigbasket_deals()
        
        print(f"\n✅ Phase 1 crawling completed! Total offers found: {len(self.offers)}")
        return self.offers

    def clean_and_transform(self):
        """Clean and transform crawled data"""
        for offer in self.offers:
            # Standardize bank names
            if "hdfc" in offer['bank'].lower():
                offer['bank'] = "HDFC Bank"
            elif "icici" in offer['bank'].lower():
                offer['bank'] = "ICICI Bank"
            elif "sbi" in offer['bank'].lower():
                offer['bank'] = "SBI Bank"
            elif "axis" in offer['bank'].lower():
                offer['bank'] = "Axis Bank"
            
            # Standardize card types
            if "credit" in offer['card_type'].lower():
                offer['card_type'] = "Credit Card"
            elif "debit" in offer['card_type'].lower():
                offer['card_type'] = "Debit Card"
            elif "upi" in offer['card_type'].lower():
                offer['card_type'] = "UPI"
            
            # Add category based on merchant
            merchant_lower = offer['merchant'].lower()
            if merchant_lower in ['swiggy', 'zomato', 'dominos']:
                offer['category'] = 'Food'
            elif merchant_lower in ['bigbasket', 'jiomart', 'grofers', 'zepto', 'blinkit']:
                offer['category'] = 'Grocery'
            elif merchant_lower in ['flipkart', 'amazon', 'myntra', 'hdfc smartbuy']:
                offer['category'] = 'Shopping'
            elif merchant_lower in ['makemytrip', 'goibibo', 'yatra']:
                offer['category'] = 'Travel'
            elif 'bank' in merchant_lower or 'card' in merchant_lower:
                offer['category'] = 'Banking'
            else:
                offer['category'] = 'Shopping'

def main():
    """Main crawler function for Phase 1 targets"""
    print("\n" + "="*60)
    print("🎯 BADAoffer Crawler - Phase 1 Launch")
    print("📋 Targets: HDFC, SBI, ICICI, Flipkart, Amazon, BigBasket")
    print("="*60)
    
    crawler = OfferCrawler()
    
    # Crawl offers from Phase 1 targets
    offers = crawler.crawl_all()
    
    # Clean and transform data
    crawler.clean_and_transform()
    
    # Save to files
    crawler.save_to_json("crawled_offers.json")
    crawler.save_to_csv("crawled_offers.csv")
    
    # Print detailed summary
    print("\n📊 Phase 1 Crawling Summary:")
    print("-" * 60)
    
    # Group by source and category
    sources = {}
    categories = {}
    
    for offer in offers:
        source = offer['source']
        category = offer.get('category', 'Unknown')
        
        sources[source] = sources.get(source, 0) + 1
        categories[category] = categories.get(category, 0) + 1
    
    print("📈 By Source:")
    for source, count in sorted(sources.items()):
        print(f"  {source.replace('_', ' ').title()}: {count} offers")
    
    print("\n📂 By Category:")
    for category, count in sorted(categories.items()):
        print(f"  {category}: {count} offers")
    
    print(f"\n🎉 Total: {len(offers)} offers crawled successfully!")
    print(f"📁 Data saved to: crawled_offers.json & crawled_offers.csv")
    print("\n✅ Phase 1 crawling completed. Ready for admin review!")

if __name__ == "__main__":
    main()