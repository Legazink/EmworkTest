import math
from datetime import datetime, timedelta
def harversin(lat1, lon1, lat2, lon2):
    r = 6371000
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)

    a = math.sin(dlat / 2)**2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    return r * c

def assignRider(order,riders, range_radius=5000):
    current_time = datetime.now()
    two_minute_ago = current_time - timedelta(minutes=2)

    #กรองคนไม่อัพเดทพิกัด
    riders_active_data = []
    for rider in riders:
        rider_time  = datetime.fromisoformat(rider['last_updated_at'].replace('Z','+00:00')).replace(tzinfo=None)
        if rider_time >= two_minute_ago:
            riders_active_data.append(rider)
            
    if not riders_active_data:
        # return fall_back(order,riders,range_radius)
        return "No rider Active at this time "
    
    accept_riders = []
    for rider in riders_active_data:
        distance = harversin(order['restaurant_lat'],order['restaurant_lon'],rider['rider_lat'],rider['rider_lon'])
        if distance <= range_radius:
            rider_copy = rider.copy()
            rider_copy['distance']=distance
            accept_riders.append(rider_copy)
    
    #กรณีไม่มีใครอยู่ใน 5 km    
    if not accept_riders:
        return fall_back(order, riders, range_radius)
    
    accept_riders.sort(key=lambda x: (x['distance'], -x['rating']))
    
    best_rider = accept_riders[0]
    for r in accept_riders[1:]:
        if abs(r['distance']-best_rider['distance'])<= 500:
            if r['rating']> best_rider['rating']:
                best_rider = r 
        else:
            break
        
    return best_rider
    
def fall_back(order,riders, current_radius):
    max_limit_radius = 10000
    step_increase = 2000
    
    if current_radius >= max_limit_radius:
        return "No rider available in 10KM"
    
    next_radius = current_radius+step_increase
    
    return assignRider(order,riders, next_radius)
