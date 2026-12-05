const reader = new URL('read.html', location.href);
reader.search = location.search;
reader.hash = location.hash;
location.replace(reader.href);
