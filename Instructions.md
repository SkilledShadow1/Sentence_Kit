# Instructions 

## Prerequisites 

- **Git** (any recent version is sufficient) 
- **Node.js 22.13.0 or newer** (24 is recommended) 
    - Vite 8 requires `^20.19.0 || >=22.12.0` and ESLint 10 requires `^20.19.0 || ^22.13.0 || >=24`, so 22.13+ satisfies both. 
- **npm 10 or newer**

## Instructions for local setup
1. To run locally, begin by opening a terminal and cloning the Sentence Kit GitHub Repository 
```
git clone https://github.com/SkilledShadow1/Sentence_Kit.git
```
2. Once cloned, make sure you are in the Sentence_Kit directory 
```
cd Sentence_Kit
```
3. Then, install the necessary dependencies 
```
npm install
```
4. Finally, run Sentence Kit
```
npm run dev
```

Sentence Kit will now be running locally at http://localhost:5173/

## Running Tests

1. Install playwright (if not already installed)
```
npx playwright install
```

2. Run tests
```
npm test
```