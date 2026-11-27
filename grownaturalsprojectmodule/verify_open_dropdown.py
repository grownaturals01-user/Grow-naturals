from find_selectors_in_rendered import TreeBuilder, Node, match_selector

# If HeaderStyleDropdown is open:
# dropdownRef (div.relative.inline-block) has 2 children:
# 1. button
# 2. div (the menu: absolute z-50 mt-2 ...)
# Let's see what happens to the div hierarchy when the dropdown is open or closed!
