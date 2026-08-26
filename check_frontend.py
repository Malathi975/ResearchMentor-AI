import requests
import re

url = "https://research-mentor-ai-six.vercel.app/login"
try:
    html = requests.get(url).text
    js_files = re.findall(r'src="(/assets/[^"]+\.js)"', html)
    print("JS files:", js_files)
    
    for js in js_files:
        js_url = "https://research-mentor-ai-six.vercel.app" + js
        js_content = requests.get(js_url).text
        print(f"\n--- JS File: {js} ---")
        if "127.0.0.1" in js_content:
            print("FOUND 127.0.0.1 IN FILE!")
            idx = js_content.find("127.0.0.1")
            print("Context:", js_content[max(0, idx-50):min(len(js_content), idx+50)])
        else:
            print("No 127.0.0.1 found in this JS file.")
        
        if "onrender.com" in js_content:
            print("FOUND onrender.com IN FILE!")
        
        # Check if import.meta.env values were baked in
        if "VITE_API_BASE_URL" in js_content:
            print("VITE_API_BASE_URL exists in code.")
        
except Exception as e:
    print("Error:", e)
