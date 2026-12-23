with open('app.js','r',encoding='utf-8') as f:
    text=f.read()
print('total chars', len(text))
print('backticks modulo 2:', text.count('`')%2)
lines=text.splitlines()
for i,line in enumerate(lines,1):
    if line.endswith('\\'):
        print('line ending with backslash', i, line[:80])
