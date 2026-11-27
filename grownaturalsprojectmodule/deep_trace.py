import re

# In ProjectDetailView:
with open('src/components/project-detail/ProjectDetailView.tsx') as f:
    text = f.read()

# Let's search for "div" nesting depth or any structure with 5 divs
print("ProjectDetailView length:", len(text))
