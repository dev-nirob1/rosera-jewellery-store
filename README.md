# Rosera: jewellery store template

Static HTML, Tailwind CSS v4, Preline UI, Swiper, Lucide icons (inline SVG).
Needs Node.js 20 or newer.

## Run
    npm install      # first time only
    npm run dev      # builds CSS on save, http://localhost:3000
    npm run build    # run before every push

For GitHub Pages: run the build, then commit and push (including
`assets/css/style.css`). Preline and Swiper load from the jsDelivr CDN.

## Structure
    index.html            home
    pages/                32 inner pages
    assets/css/input.css  theme colours
    assets/js/main.js     cart, wishlist, filters, sliders, forms
    assets/images/        favicon (photos load from images.unsplash.com)

## Page flow
| Click | Goes to |
|---|---|
| Logo, Home | index.html |
| Shop, Collections, About, Blog, Contact | matching page |
| Heart / user / cart icons | wishlist, account, cart |
| Category card or footer category | shop.html?category=... |
| Product card | product-NAME.html |
| Add to cart | cart.html |
| Buy now | checkout.html |
| Checkout, Place order | checkout, then order-success.html |
| Log in, Register | account.html |
| Footer links | account, FAQ, contact, terms, privacy |

## Theme (60 / 30 / 10)
White #ffffff (background), blush #fdeef3 (sections and footer),
rose #c72c68 (buttons and highlights). Edit `assets/css/input.css`.

## Before going live
- Cart, wishlist and coupon (PINK10) are stored in the visitor's browser.
- Login, payment and forms are front-end only and need a backend.
- Replace product names, prices, reviews, contact details and legal text.
- Photos are Unsplash stock images; check that each matches its product.
- Ring size is not saved with the cart.
