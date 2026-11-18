#!/bin/bash
grep -c ERROR /app/big.log > /app/count.txt
echo 48213 > /app/port.txt
