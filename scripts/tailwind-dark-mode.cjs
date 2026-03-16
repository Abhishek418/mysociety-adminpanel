const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '..', 'src');

function walk(dir, callback) {
    fs.readdir(dir, function(err, list) {
        if (err) return callback(err);
        let pending = list.length;
        if (!pending) return callback(null);
        list.forEach(function(file) {
            file = path.resolve(dir, file);
            fs.stat(file, function(err, stat) {
                if (stat && stat.isDirectory()) {
                    walk(file, function(err, res) {
                        if (!--pending) callback(null);
                    });
                } else {
                    if (file.endsWith('.tsx') || file.endsWith('.ts')) {
                        processFile(file);
                    }
                    if (!--pending) callback(null);
                }
            });
        });
    });
}

const map = [
    // Backgrounds
    { search: /bg-white/g, replace: 'bg-white dark:bg-slate-800' },
    { search: /bg-gray-50/g, replace: 'bg-gray-50 dark:bg-slate-900' },
    { search: /bg-gray-100/g, replace: 'bg-gray-100 dark:bg-slate-800' },
    { search: /bg-gray-200/g, replace: 'bg-gray-200 dark:bg-slate-700' },
    { search: /bg-slate-50/g, replace: 'bg-slate-50 dark:bg-slate-900' },
    // Text colors
    { search: /text-gray-900/g, replace: 'text-gray-900 dark:text-white' },
    { search: /text-gray-800/g, replace: 'text-gray-800 dark:text-gray-100' },
    { search: /text-gray-700/g, replace: 'text-gray-700 dark:text-gray-200' },
    { search: /text-gray-600/g, replace: 'text-gray-600 dark:text-gray-300' },
    { search: /text-gray-500/g, replace: 'text-gray-500 dark:text-gray-400' },
    { search: /text-slate-900/g, replace: 'text-slate-900 dark:text-white' },
    { search: /text-slate-600/g, replace: 'text-slate-600 dark:text-slate-300' },
    { search: /text-slate-500/g, replace: 'text-slate-500 dark:text-slate-400' },
    // Borders
    { search: /border-gray-100/g, replace: 'border-gray-100 dark:border-slate-700' },
    { search: /border-gray-200/g, replace: 'border-gray-200 dark:border-slate-700' },
    { search: /border-gray-300/g, replace: 'border-gray-300 dark:border-slate-600' },
    // Hover states
    { search: /hover:bg-gray-50/g, replace: 'hover:bg-gray-50 dark:hover:bg-slate-700' },
    { search: /hover:bg-gray-100/g, replace: 'hover:bg-gray-100 dark:hover:bg-slate-700' },
    { search: /hover:bg-gray-200/g, replace: 'hover:bg-gray-200 dark:hover:bg-slate-600' },
];

function processFile(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;

    // To avoid doubling up (e.g., bg-white dark:bg-slate-800 dark:bg-slate-800)
    // we only match if it's NOT followed by a dark: equivalent.
    // simpler hack: just run search/replace, then fix duplicates
    map.forEach(rule => {
        content = content.replace(rule.search, rule.replace);
    });

    // Cleanup deduplications
    content = content.replace(/dark:bg-slate-800\s+dark:bg-slate-800/g, 'dark:bg-slate-800');
    content = content.replace(/dark:text-white\s+dark:text-white/g, 'dark:text-white');
    content = content.replace(/dark:bg-slate-900\s+dark:bg-slate-900/g, 'dark:bg-slate-900');
    content = content.replace(/dark:text-gray-300\s+dark:text-gray-300/g, 'dark:text-gray-300');
    content = content.replace(/dark:text-gray-[0-9]+\s+dark:text-gray-[0-9]+/g, function(match) {
        return match.split(/\s+/)[0];
    });
    content = content.replace(/dark:bg-slate-[0-9]+\s+dark:bg-slate-[0-9]+/g, function(match) {
        return match.split(/\s+/)[0];
    });
    content = content.replace(/dark:border-slate-[0-9]+\s+dark:border-slate-[0-9]+/g, function(match) {
        return match.split(/\s+/)[0];
    });
    
    // Also clean up edge cases where it was already applied
    content = content.replace(/bg-white\s+dark:bg-slate-800\s+dark:bg-slate-800/g, 'bg-white dark:bg-slate-800');

    if (content !== original) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Updated ${path.relative(__dirname, filePath)}`);
    }
}

walk(srcDir, function(err) {
    if (err) throw err;
    console.log('Finished processing files.');
});
