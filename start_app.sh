#!/bin/bash

# File Upload Application Starter (Linux version)

menu() {
    clear
    echo "==============================================="
    echo "File Upload Application Starter"
    echo "==============================================="
    echo "1. Start Backend Service"
    echo "2. Start Frontend Service"
    echo "3. Start All Services"
    echo "4. Exit"
    echo "==============================================="
    read -p "Enter your choice: " choice
    
    case $choice in
        1) start_backend ;;
        2) start_frontend ;;
        3) start_all ;;
        4) exit 0 ;;
        *) echo "Invalid choice. Please try again."; sleep 2; menu ;;
    esac
}

start_backend() {
    echo "Starting backend service..."
    cd backend
    if command -v gnome-terminal &> /dev/null; then
        gnome-terminal --title="Backend Service" -- bash -c "node app.js; exec bash"
    elif command -v xterm &> /dev/null; then
        xterm -T "Backend Service" -e "node app.js; exec bash"
    elif command -v konsole &> /dev/null; then
        konsole --title="Backend Service" -e "bash -c 'node app.js; exec bash'"
    else
        echo "No terminal emulator found, starting in current terminal..."
        node app.js
    fi
    echo "Backend service started. Check the new window for status."
    read -p "Press Enter to return to menu..."
    cd ..
    menu
}

start_frontend() {
    echo "Starting frontend service..."
    cd frontend
    if command -v gnome-terminal &> /dev/null; then
        gnome-terminal --title="Frontend Service" -- bash -c "npm run dev; exec bash"
    elif command -v xterm &> /dev/null; then
        xterm -T "Frontend Service" -e "npm run dev; exec bash"
    elif command -v konsole &> /dev/null; then
        konsole --title="Frontend Service" -e "bash -c 'npm run dev; exec bash'"
    else
        echo "No terminal emulator found, starting in current terminal..."
        npm run dev
    fi
    echo "Frontend service started. Check the new window for status."
    read -p "Press Enter to return to menu..."
    cd ..
    menu
}

start_all() {
    echo "Starting all services..."
    cd backend
    if command -v gnome-terminal &> /dev/null; then
        gnome-terminal --title="Backend Service" -- bash -c "node app.js; exec bash"
    elif command -v xterm &> /dev/null; then
        xterm -T "Backend Service" -e "node app.js; exec bash"
    elif command -v konsole &> /dev/null; then
        konsole --title="Backend Service" -e "bash -c 'node app.js; exec bash'"
    else
        echo "No terminal emulator found, starting in current terminal..."
        node app.js
    fi
    cd ..
    cd frontend
    if command -v gnome-terminal &> /dev/null; then
        gnome-terminal --title="Frontend Service" -- bash -c "npm run dev; exec bash"
    elif command -v xterm &> /dev/null; then
        xterm -T "Frontend Service" -e "npm run dev; exec bash"
    elif command -v konsole &> /dev/null; then
        konsole --title="Frontend Service" -e "bash -c 'npm run dev; exec bash'"
    else
        echo "No terminal emulator found, starting in current terminal..."
        npm run dev
    fi
    cd ..
    echo "All services started. Check the new windows for status."
    echo "Frontend URL: http://10.28.1.51:3000/"
    echo "Backend URL: http://10.28.1.51:3002/"
    read -p "Press Enter to return to menu..."
    menu
}

# Start menu
menu
