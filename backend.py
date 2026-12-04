from flask import Flask,request, jsonify
from flask_cors import CORS
import os
from dotenv import load_dotenv
import mysql.connector
load_dotenv()

MYSQLPW = os.getenv('DBPASSWORD')
if MYSQLPW == None:
    print("ei oo db salasanaa")
    print("Tee .env tiedosto, kirjoita sinne DBPASSWORD= ja sen jälkeen kirjoita tietokantasi salasana. tämä ei koskaan mene githubiin.")
    exit(0)

connection = mysql.connector.connect(
    host="localhost",
    port=3306,
    user="root",
    password=MYSQLPW,
    database="flight_game"
)

def fetchone(query, params=()): 
    cursor = connection.cursor()
    cursor.execute(query, params)
    result = cursor.fetchone()
    cursor.close()
    return result
def fetchall(query, params=()): 
    cursor = connection.cursor()
    cursor.execute(query, params)
    result = cursor.fetchall()
    cursor.close()
    return result


app = Flask(__name__)
CORS(app, origins="*")
@app.route('/airports')
def airports():
    result = fetchall("""
        SELECT *
        FROM airport
    """)
    if result == None:
        return {
            "error": "Not foundia"
        }
    return result
@app.route('/leaderboard')
def leaderboard():
    result = fetchall("""
        SELECT *
        FROM leaderboard
    """)
    if result == None:
        return {
            "error": "Not foundia"
        }
    return result
@app.route('/airport/<icao>')
def airport(icao):
    result = fetchone("""
        SELECT *
        FROM airport WHERE ident = %s
    """, (icao,))
    if result == None:
        return {
            "error": "Not foundia"
        }
    return {
        "id": result[0],
        "ident": result[1],
        "type": result[2],
        "name": result[3],
        "latitude_deg": result[4],
        "longitude_deg": result[5],
        "elevation_ft": result[6],
        "contitent": result[7],
        "iso_country": result[8],
        "municipality": result[9],
        "scheduled_service": result[10],
        "gps_code": result[11],
        "iata_code": result[12],
        "local_code": result[13],
        "home_link": result[14],
        "wikipedia_link": result[15],
        "keywords": result[16]
    }
@app.route('/starter')
def starter():
    # periaatteessa voisi hardcodee suoraan pelikoodiin, mutta tää on sillee helpompaa 
    # koska voi vaa päivittää näitä ja kaikki (jopa vanhat versiot) saa nää uudet
    starterairports = [
        "FSIA", #Seychelles International Airport
        "OMDB", #Dubai International Airport
        "EDDB", #Berlin Brandenburg Airport
        "KMIA", #Miami International Airport
        "SKBO", #El Dorado International Airport
        "YMML" #Melbourne International Airport
        ]
    return starterairports
@app.route('/save', methods=["POST"])
def save():
    nimi = request.json['nimi']
    userpoints = request.json['userpoints']
    lentokentät = request.json['lentokentät']
    start = request.json['start']
    end = request.json['end']

    # tarkista onko leaderboard pöytää
    onpöytä = False
    cursor = connection.cursor()

    cursor.execute("SHOW TABLES")

    for x in cursor:
        x = x[0]
        if x == "leaderboard":
            onpöytä = True
    if onpöytä == False:
        # ok tehdään uus pöytä
        cursor = connection.cursor()

        cursor.execute("CREATE TABLE leaderboard (name TEXT, userpoints INT, lentokentat INT, start BIGINT, end BIGINT)")

    cursor = connection.cursor()

    sql = "INSERT INTO leaderboard(name, userpoints, lentokentat,start,end) VALUES (%s, %s, %s, %s, %s)"
    val = (nimi, userpoints, lentokentät, start, end)
    cursor.execute(sql, val)

    connection.commit()
    return {
        "success": True
    }

app.run(use_reloader=True, host='127.0.0.1', port=3000)
