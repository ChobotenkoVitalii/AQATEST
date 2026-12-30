// Requests for one API resource, such as "posts" or "users".
// Every method returns the raw response, and the spec files decide what is correct.
export class ResourceClient {
    constructor(request, resource) {
        this.request = request;
        this.path = `/${resource}`;
    }
    list(params){
        return this.request.get(this.path, { params });
    }
    get(id){
        return this.request.get(`${this.path}/${id}`);
    }
    // The API is behind a cache. A unique parameter, which the API ignores, gets past it.
    getUncached(id){
        return this.request.get(`${this.path}/${id}`, { params: { nocache: Date.now() } });
    }
    listNested(id, nestedResource){
        return this.request.get(`${this.path}/${id}/${nestedResource}`);
    }
    // Pass a Buffer to send the body exactly as it is: Playwright turns invalid JSON text into valid JSON.
    create(data, headers){
        return this.request.post(this.path, { data, headers });
    }
    replace(id, data){
        return this.request.put(`${this.path}/${id}`, { data });
    }
    update(id, data){
        return this.request.patch(`${this.path}/${id}`, { data });
    }
    remove(id){
        return this.request.delete(`${this.path}/${id}`);
    }
}
